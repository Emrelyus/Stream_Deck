// Tablet Deck sunucusu: arayüzü yayınlar, tabletle WebSocket üzerinden konuşur,
// komutları helper/DeckHelper.exe'ye iletir. Wi-Fi ve USB aynı portu kullanır.
const http = require('http');
const https = require('https');
const net = require('net');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { WebSocketServer } = require('ws');
const qrcode = require('qrcode-generator');

// ---------- Ayarlar ----------
const CONFIG = path.join(__dirname, 'config.json');
const config = Object.assign({
  port: 8765,
  city: { name: 'İstanbul', lat: 41.01, lon: 28.95 },
  pins: [],
  token: crypto.randomBytes(24).toString('hex'),
}, fs.existsSync(CONFIG) ? JSON.parse(fs.readFileSync(CONFIG, 'utf8')) : {});
const saveConfig = () => fs.writeFileSync(CONFIG, JSON.stringify(config, null, 2));
saveConfig();
const PORT = Number(process.env.PORT) || config.port;

const newPin = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0');
let pin = newPin(), pinFails = 0;

// ---------- Durum ----------
const state = {
  city: config.city, pins: config.pins, apps: [], chrome: [], devices: [],
  audio: null, mic: null, desk: null, media: null, system: null, weather: null, stats: null, top: null, clip: null, usage: null, agy: null, disks: null, fx: null, boot: null,
  off: { left: null }, https: false,
};
const history = [];                 // son 2 dakika: [cpu, gpu]
const icons = new Map();            // uygulama simgeleri
const iconWaiters = new Map();
const clients = new Set();

const send = (ws, t, d) => ws.readyState === 1 && ws.send(JSON.stringify({ t, d }));
const broadcast = (t, d) => { for (const ws of clients) send(ws, t, d); };
const set = (k, v) => { state[k] = v; broadcast(k, v); };

// ---------- Windows yardımcı programı ----------
let helper = null;
function startHelper() {
  const exe = require('./helper/build.js')();
  const p = helper = spawn(exe, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
  p.stdin.on('error', () => {});
  require('readline').createInterface({ input: p.stdout }).on('line', line => {
    let m; try { m = JSON.parse(line); } catch { return; }
    onHelper(m.t, m.d);
  });
  p.on('error', e => console.error('Yardımcı program açılamadı:', e.message));
  p.on('exit', code => {
    if (helper !== p) return;
    helper = null;
    console.error(`Yardımcı program kapandı (${code}), yeniden başlatılıyor...`);
    setTimeout(startHelper, 2000);
  });
}
const cmd = o => helper && helper.stdin.write(JSON.stringify(o) + '\n');

function onHelper(t, d) {
  switch (t) {
    case 'stats':
      history.push([d.cpu, d.gpu]);
      if (history.length > 120) history.shift();
      set('stats', d);
      break;
    case 'icon':
      icons.set(d.id, Buffer.from(d.png, 'base64'));
      (iconWaiters.get(d.id) || []).forEach(f => f(icons.get(d.id)));
      iconWaiters.delete(d.id);
      break;
    case 'apps':
      d.sort((a, b) => a.name.localeCompare(b.name, 'tr')); set('apps', d); break;
    case 'ramFreed':
      broadcast('toast', d >= 50 ? `RAM boşaltıldı, ${d >= 1000 ? (d / 1024).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' GB' : d + ' MB'} yer açıldı` : 'RAM boşaltıldı, zaten boşaltılacak pek bir şey yoktu'); break;
    case 'screenshot':
      broadcast('toast', 'Ekran görüntüsü kaydedildi ve panoya kopyalandı'); break;
    case 'error':
      console.error('Komut hatası:', d.cmd, d.message);
      broadcast('toast', 'Yapılamadı: ' + d.message); break;
    case 'log': console.log(d); break;
    default: if (t in state) set(t, d);
  }
}

// ---------- Claude kullanımı ----------
// claude-usage.json dosyasını Claude Code'daki "tablet-deck-usage" eklentisi yazar
const USAGE = path.join(__dirname, 'claude-usage.json');
let usageSeen = 0;
function readUsage() {
  try {
    const m = fs.statSync(USAGE).mtimeMs;
    if (m === usageSeen) return;
    const u = JSON.parse(fs.readFileSync(USAGE, 'utf8'));
    if (!Array.isArray(u.windows)) return;
    usageSeen = m;
    set('usage', u);
  } catch {}      // dosya yok ya da o an yazılıyor: sonraki turda yine bakılır
}
readUsage(); setInterval(readUsage, 3000);

// ---------- Antigravity kotası ----------
// Google'ın "agy usage --json" komutu: model çalıştırmaz, token harcamaz
const AGY = path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe');
function readAgy() {
  if (!fs.existsSync(AGY)) return;
  require('child_process').execFile(AGY, ['usage', '--json'], { timeout: 45000, windowsHide: true }, (err, out) => {
    try {
      const groups = JSON.parse(out).command.data.groups.map(g => ({
        name: /gemini/i.test(g.name) ? 'Gemini' : 'Claude/GPT',
        windows: g.buckets.filter(b => typeof b.remaining_fraction === 'number').map(b => ({
          kind: b.window === '5h' ? 'five_hour' : b.window === 'weekly' ? 'seven_day' : b.window,
          used: Math.round((1 - b.remaining_fraction) * 1000) / 10, resetsAt: b.reset_time || null })),
      }));
      set('agy', { at: new Date().toISOString(), groups });
    } catch { if (!state.agy) set('agy', { at: null, groups: [] }); }      // okunamazsa eski değer, yaşıyla birlikte kalır
  }).stdin?.end();
}
readAgy(); setInterval(readAgy, 180000);

// ---------- Döviz (Merkez Bankası günlük kuru, satış) ----------
const TCMB = 'https://www.tcmb.gov.tr/kurlar/';
async function bulletin(file) {
  const r = await fetch(TCMB + file, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) return null;      // hafta sonu ve tatilde bülten çıkmaz
  const x = await r.text(), rate = c => Number((x.match(new RegExp(`CurrencyCode="${c}"[\\s\\S]*?<ForexSelling>([\\d.]+)<`)) || [])[1]) || null;
  const date = (x.match(/Tarih="([\d.]+)"/) || [])[1];
  return date ? { date, USD: rate('USD'), EUR: rate('EUR') } : null;
}
async function fx() {
  try {
    const now = await bulletin('today.xml');
    if (!now) throw new Error('bülten okunamadı');
    if (state.fx && state.fx.date === now.date) return;
    const [d, m, y] = now.date.split('.').map(Number);
    let old = null;
    for (let i = 1; i <= 12 && !old; i++) {
      const t = new Date(Date.UTC(y, m - 1, d - i)), p = n => String(n).padStart(2, '0');
      old = await bulletin(`${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}/${p(t.getUTCDate())}${p(t.getUTCMonth() + 1)}${t.getUTCFullYear()}.xml`);
    }
    set('fx', { date: now.date, rates: ['USD', 'EUR'].map(c => ({ c, v: now[c], old: old && old[c] })) });
  } catch (e) { console.error('Döviz alınamadı:', e.message); if (!state.fx) setTimeout(fx, 60000); }
}
fx(); setInterval(fx, 20 * 60000);
// Merkez Bankası bülteninde altın yok: gram ve çeyrek altın (TL, satış) Truncgil Finans'tan
async function gold() {
  try {
    const r = await fetch('https://finans.truncgil.com/v4/today.json', { signal: AbortSignal.timeout(10000) });
    const j = await r.json(), pick = g => { const v = Number(g && g.Selling); return v > 0 ? { v, pct: Number.isFinite(g.Change) ? g.Change : null } : null; }, g = pick(j.GRA);
    if (!g) throw new Error('gram altın okunamadı');
    set('gold', { ...g, quarter: pick(j.CEYREKALTIN), at: String(j.Update_Date || '') });
  } catch (e) { console.error('Altın alınamadı:', e.message); if (!state.gold) setTimeout(gold, 60000); }
}
gold(); setInterval(gold, 10 * 60000);
state.boot = Date.now() - os.uptime() * 1000;

// ---------- Kapat / süreli kapat ----------
let offEnd = 0;
function setOff(seconds) {
  const n = Number(seconds);
  offEnd = n > 0 ? Date.now() + Math.min(Math.max(n, 10), 12 * 3600) * 1000 : 0;      // en az 10 sn: yanlış dokunuş iptal edilebilsin
  offTick();
}
function offTick() {
  const left = offEnd ? Math.max(0, Math.ceil((offEnd - Date.now()) / 1000)) : null;
  if (left === 0) { offEnd = 0; set('off', { left: null }); return cmd({ c: 'shutdown' }); }
  const shown = left > 60 ? Math.ceil(left / 60) * 60 : left;      // son dakikaya kadar dakikada bir haber ver
  if (shown !== state.off.left) set('off', { left: shown });
}
setInterval(offTick, 500);

// ---------- Hava durumu (open-meteo, anahtar gerektirmez) ----------
async function weather() {
  try {
    const { lat, lon } = config.city;
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`, { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    set('weather', { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, day: !!j.current.is_day,
      max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]),
      days: j.daily.time.slice(1).map((d, i) => ({ d, code: j.daily.weather_code[i + 1], max: Math.round(j.daily.temperature_2m_max[i + 1]), min: Math.round(j.daily.temperature_2m_min[i + 1]) })) });
  } catch (e) { console.error('Hava durumu alınamadı:', e.message); setTimeout(weather, 60000); }
}
async function setCity(ws, name) {
  try {
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=' + encodeURIComponent(name), { signal: AbortSignal.timeout(10000) });
    const hit = ((await r.json()).results || [])[0];
    if (!hit) return send(ws, 'toast', 'Şehir bulunamadı');
    config.city = { name: hit.name, lat: hit.latitude, lon: hit.longitude };
    saveConfig(); set('city', config.city); weather();
  } catch { send(ws, 'toast', 'Şehir aranamadı, internet bağlantısını kontrol edin'); }
}

// ---------- Tabletten gelen komutlar ----------
const PASS = new Set(['volume', 'mute', 'mic', 'device', 'chrome', 'windows', 'desktop', 'dark', 'screenOff', 'lock', 'ramFree',
  'media', 'move', 'wheel', 'button', 'text', 'keys', 'clipSet', 'clipClear', 'launch', 'scan']);
const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');
const photoDir = () => path.join(state.system?.pictures || path.join(os.homedir(), 'Pictures'), 'Tablet Deck');

function onCommand(ws, m) {
  if (PASS.has(m.c)) return cmd(m);
  if (m.c === 'awake') { ws.awake = String(m.v).slice(0, 120); return; }
  if (m.c === 'screenshot') return cmd({ c: 'screenshot', path: path.join(photoDir(), `Ekran_${stamp()}.png`) });
  if (m.c === 'off') return setOff(m.v);
  if (m.c === 'city' && typeof m.v === 'string' && m.v.trim()) return setCity(ws, m.v.trim());
  if (m.c === 'pin' && typeof m.id === 'string') {
    config.pins = config.pins.includes(m.id) ? config.pins.filter(x => x !== m.id) : [...config.pins, m.id];
    saveConfig(); return set('pins', config.pins);
  }
  if (m.c === 'openPhotos') { fs.mkdirSync(photoDir(), { recursive: true }); spawn('explorer.exe', [photoDir()], { stdio: 'ignore' }); }
}

// ---------- Güvenlik ----------
// Bilgisayarın kendisi ve USB (adb reverse) 127.0.0.1'den gelir, eşleştirme istemez.
// Host denetimi, kötü niyetli bir sitenin DNS hilesiyle yerel sayılmasını önler.
const isLocal = req => /^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress || '') &&
  /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');
const sameOrigin = req => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };
const tokenOk = t => typeof t === 'string' && t.length === config.token.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(config.token));

// ---------- HTTP ----------
const PUBLIC = path.join(__dirname, 'public');
const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
  '/icon.svg': ['icon.svg', 'image/svg+xml'], '/flag-USD.svg': ['flag-USD.svg', 'image/svg+xml'], '/flag-EUR.svg': ['flag-EUR.svg', 'image/svg+xml'], '/flag-XAU.svg': ['flag-XAU.svg', 'image/svg+xml'], '/manifest.json': ['manifest.json', 'application/json'], '/pc': ['pc.html', 'text/html'] };

const handler = (req, res) => {
  const url = new URL(req.url, 'http://x');
  const end = (code, body = '', type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Frame-Options': 'DENY' }); res.end(body); };

  if (url.pathname.startsWith('/pc') && !isLocal(req)) return end(403, 'Bu sayfa yalnızca bilgisayarda açılır.');
  if (url.pathname === '/pc.json') return end(200, JSON.stringify(pcInfo()), 'application/json');

  if (url.pathname === '/icon') {
    if (!isLocal(req) && !tokenOk(url.searchParams.get('k'))) return end(403);
    const id = url.searchParams.get('id');
    const out = png => png && png.length ? (res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' }), res.end(png)) : end(404);
    if (icons.has(id)) return out(icons.get(id));
    if (!helper || !state.apps.some(a => a.id === id)) return end(404);
    if (iconWaiters.has(id)) return iconWaiters.get(id).push(out);
    iconWaiters.set(id, [out]);
    return cmd({ c: 'icon', id });
  }

  if (url.pathname === '/upload' && req.method === 'POST') {
    if (!sameOrigin(req) || (!isLocal(req) && !tokenOk(req.headers['x-token']))) return end(403);
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'image/gif': '.gif' }[req.headers['content-type']];
    if (!ext) return end(415, 'Bu dosya türü desteklenmiyor');
    fs.mkdirSync(photoDir(), { recursive: true });
    const file = path.join(photoDir(), `Foto_${stamp()}_${crypto.randomBytes(2).toString('hex')}${ext}`);
    const w = fs.createWriteStream(file);
    let size = 0;
    const fail = () => { w.destroy(); fs.unlink(file, () => {}); };
    req.on('data', c => { if ((size += c.length) > 60e6) { fail(); req.destroy(); } });
    req.on('aborted', fail);
    w.on('error', () => end(500));
    w.on('finish', () => end(200, path.basename(file)));
    return req.pipe(w);
  }

  const f = FILES[url.pathname];
  if (!f || req.method !== 'GET') return end(404);
  fs.readFile(path.join(PUBLIC, f[0]), (e, b) => e ? end(404) : end(200, b, f[1]));
};

// Tablet ekranını açık tutan Wake Lock yalnızca https'te çalışır. Sertifika bu bilgisayarda bir kez üretilir.
async function certificate() {
  const file = path.join(__dirname, 'cert.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const c = await require('selfsigned').generate([{ name: 'commonName', value: 'Tablet Deck' }],
    { keySize: 2048, algorithm: 'sha256', notAfterDate: new Date(Date.now() + 3650 * 864e5) });
  const out = { key: c.private, cert: c.cert };
  fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

// http ve https aynı portta: TLS bağlantısının ilk baytı her zaman 0x16'dır
const plain = http.createServer(handler);
const secure = https.createServer(handler);
secure.on('tlsClientError', (e, s) => s.destroy());
const server = net.createServer(s => {
  s.on('error', () => {});
  s.setTimeout(10000, () => s.destroy());
  s.once('data', b => {
    s.pause(); s.setTimeout(0); s.removeAllListeners('timeout'); s.unshift(b);
    (b[0] === 0x16 ? secure : plain).emit('connection', s);
    process.nextTick(() => s.resume());
  });
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ noServer: true, path: '/ws', maxPayload: 256 * 1024, verifyClient: ({ req }) => sameOrigin(req) });
for (const s of [plain, secure]) s.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, ws => wss.emit('connection', ws, req)));
wss.on('connection', (ws, req) => {
  let authed = false;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  const accept = () => {
    authed = true;
    clients.add(ws);
    ws.awake = '';
    ws.link = isLocal(req) ? 'usb' : 'wifi';
    send(ws, 'hello', { token: config.token, link: ws.link, history, state });
  };
  if (isLocal(req)) accept();
  ws.on('error', () => {});
  ws.on('close', () => clients.delete(ws));
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (authed) return onCommand(ws, m);
    if (m.t === 'auth' && tokenOk(m.token)) return accept();
    if (m.t === 'pair') {
      if (String(m.pin) === pin) { pin = newPin(); pinFails = 0; return accept(); }
      // Tahmin denemelerine karşı: 5 yanlışta kod değişir
      if (++pinFails >= 5) { pin = newPin(); pinFails = 0; }
      return setTimeout(() => send(ws, 'pairFail', 'Kod yanlış. Bilgisayardaki güncel kodu girin.'), 1000);
    }
    send(ws, 'needPair');
  });
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);

// ---------- USB (adb reverse) ----------
const usb = { adb: null, devices: [] };
const LA = process.env.LOCALAPPDATA || '';
const findAdb = () => [
  path.join(__dirname, 'platform-tools', 'adb.exe'),
  path.join(LA, 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  path.join(LA, 'Microsoft', 'WinGet', 'Packages', 'Google.PlatformTools_Microsoft.Winget.Source_8wekyb3d8bbwe', 'platform-tools', 'adb.exe'),
  ...(process.env.PATH || '').split(';').filter(Boolean).map(p => path.join(p, 'adb.exe')),
].find(p => fs.existsSync(p)) || null;
const adb = (...a) => new Promise((ok, no) => execFile(usb.adb, a, { timeout: 15000, windowsHide: true }, (e, out) => e ? no(e) : ok(out)));

const opened = new Set();
async function usbLoop() {
  try {
    usb.adb = usb.adb || findAdb();
    if (usb.adb) {
      const list = (await adb('devices')).split(/\r?\n/).slice(1).map(l => l.split('\t')).filter(x => x.length === 2).map(([id, st]) => ({ id, state: st.trim() }));
      for (const id of opened) if (!list.some(d => d.id === id && d.state === 'device')) opened.delete(id);
      for (const d of list) {
        if (d.state !== 'device') continue;
        await adb('-s', d.id, 'reverse', `tcp:${PORT}`, `tcp:${PORT}`);
        if (!opened.has(d.id)) {
          opened.add(d.id);
          console.log('USB tablet bağlandı, panel açılıyor');
          await adb('-s', d.id, 'shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', `http://localhost:${PORT}/`);
        }
      }
      usb.devices = list;
    }
  } catch (e) { usb.devices = []; console.error('USB:', e.message.split('\n')[0]); }
  setTimeout(usbLoop, 4000);
}

// ---------- Bilgisayardaki bağlantı sayfası ----------
function pcInfo() {
  const urls = [];
  for (const [name, list] of Object.entries(os.networkInterfaces()))
    for (const a of list) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      urls.push({ name, url: `https://${a.address}:${PORT}/` });
  const rank = u => /wi-?fi|kablosuz|wlan/i.test(u.name) ? 0 : /^ethernet/i.test(u.name) ? 1 : 2;
  urls.sort((a, b) => rank(a) - rank(b));
  for (const u of urls) {
    const q = qrcode(0, 'M');
    q.addData(u.url + '#k=' + config.token);
    q.make();
    u.qr = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  }
  return { host: os.hostname(), pin, urls, usb: { adb: !!usb.adb, devices: usb.devices }, clients: [...clients].filter(c => c.link === 'wifi').length, awake: [...clients].map(c => `${c.link}: ${c.awake}`) };
}

const openPc = () => { if (process.argv.includes('--open')) spawn('explorer.exe', [`http://localhost:${PORT}/pc`], { stdio: 'ignore' }); };
server.on('error', e => {
  if (e.code === 'EADDRINUSE') openPc();      // zaten arka planda çalışıyor: yalnızca bağlantı sayfasını aç
  console.error(e.code === 'EADDRINUSE' ? `${PORT} portu kullanımda. Tablet Deck zaten açık olabilir.` : e.message);
  process.exit(1);
});
certificate().then(c => { secure.setSecureContext(c); state.https = true; }).catch(e => console.error('https açılamadı:', e.message)).then(() => server.listen(PORT, '0.0.0.0', () => {
  console.log(`Tablet Deck çalışıyor. Tableti bağlamak için: http://localhost:${PORT}/pc`);
  startHelper();
  weather(); setInterval(weather, 15 * 60000);
  usbLoop();
  openPc();
}));
