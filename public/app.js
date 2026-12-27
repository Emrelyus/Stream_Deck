'use strict';
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const icon = name => { const t = document.createElement('template'); t.innerHTML = `<svg><use href="#i-${name}"/></svg>`; return t.content.firstChild; };
const useIcon = (node, name) => node.setAttribute('href', '#i-' + name);

const AWAKE_WEBM = 'data:video/webm;base64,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';

// Tarayıcı depolamayı kapatmışsa panel yine çalışsın
const store = { get: () => { try { return localStorage.deckToken; } catch { return null; } }, set: v => { try { localStorage.deckToken = v; } catch {} } };
let token = store.get() || '';
if (location.hash.startsWith('#k=')) { token = location.hash.slice(3); store.set(token); history.replaceState(null, '', '/'); }

// ---------- Bağlantı ----------
let ws, S = {}, samples = [], seen = 0;
const cmd = (c, o = {}) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ c, ...o })); };

function connect() {
  const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  // Kablo çekilince tarayıcı kopmayı geç fark eder; saniyelik veri kesilirse biz kapatırız
  seen = Date.now();
  s.onopen = () => s.send(JSON.stringify({ t: 'auth', token }));
  s.onmessage = e => { seen = Date.now(); const m = JSON.parse(e.data); receive(m.t, m.d); };
  s.onclose = () => { if (ws !== s) return; showOffline(); setTimeout(connect, 1500); };
}
let pairing = false;
setInterval(() => { if (!pairing && ws && Date.now() - seen > 8000) { const s = ws; ws = null; s.close(); showOffline(); connect(); } }, 2000);

function showOffline() {
  pairing = false;
  $('offline').hidden = false; $('pairForm').hidden = true;
  $('offTitle').textContent = 'Bilgisayara bağlanılıyor';
  $('offText').textContent = 'Tablet Deck bilgisayarda açık olmalı. Bağlantı gelince panel kendiliğinden döner.';
}

function receive(t, d) {
  if (t === 'hello') {
    pairing = false;
    token = d.token; store.set(token);
    S = d.state; samples = d.history;
    $('secure').hidden = isSecureContext || !S.https;      // bilgisayar https sunmuyorsa boşa gösterme
    S.link = d.link; awakeSaid = '';
    $('offline').hidden = true;
    for (const k in render) render[k]();
    draw();
  } else if (t === 'needPair' || t === 'pairFail') {
    pairing = true;
    $('offline').hidden = false; $('pairForm').hidden = false;
    $('offTitle').textContent = 'Tableti eşleştir';
    $('offText').textContent = d || 'Bilgisayardaki bağlantı sayfasında yazan 6 haneli kodu girin.';
    $('pin').value = '';
  } else if (t === 'toast') toast(d);
  else {
    S[t] = d;
    if (t === 'stats') { samples.push([d.cpu, d.gpu]); if (samples.length > 120) samples.shift(); draw(); }
    if (render[t]) render[t]();
  }
}
$('pairForm').onsubmit = e => { e.preventDefault(); if (/^\d{6}$/.test($('pin').value)) ws.send(JSON.stringify({ t: 'pair', pin: $('pin').value })); };

let toastTimer;
function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4000); }
function sheet(title, ...body) { $('sheetTitle').textContent = title; $('sheetBody').replaceChildren(...body); $('sheet').showModal(); }
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };

// ---------- Sayfalar ----------
$('nav').onclick = e => {
  const b = e.target.closest('[data-page]');
  if (!b) return;
  document.querySelectorAll('nav [data-page]').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === b.dataset.page));
  if (b.dataset.page === 'home') draw();
};
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => toast('Tam ekran açılamadı'));
// Ekranı yatay/dik çevirir. Tarayıcı buna yalnızca tam ekranda izin verir; tabletin otomatik döndürmesi kapalıyken de çalışır.
$('turn').onclick = async () => {
  const to = matchMedia('(orientation:portrait)').matches ? 'landscape' : 'portrait';
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock(to);
  } catch { toast('Ekran buradan çevrilemedi, tabletin otomatik döndürmesini açın'); }
};

// Tablet ekranı kararmasın. Wake Lock yalnızca USB'de (localhost) var; Wi-Fi'da (http) tarayıcı onu vermez.
// Bu yüzden arkada tam ekran, sessiz bir video da döner: oynayan video ekranı açık tutar.
const awake = el('video', { id: 'awake', muted: true, loop: true, playsInline: true, src: AWAKE_WEBM });
awake.setAttribute('muted', ''); awake.setAttribute('aria-hidden', 'true');
document.body.prepend(awake);
let lock = null, awakeSaid = '';
// Sonucu bilgisayara bildir: http://localhost:8765/pc.json içinde "awake" olarak görünür
function sayAwake(v) { if (v !== awakeSaid && ws && ws.readyState === 1 && S.system) { awakeSaid = v; cmd('awake', { v }); } }
function keepAwake() {
  if (document.hidden) return;
  if (awake.paused) awake.play().catch(() => {});      // pil tasarrufu engellerse ilk dokunuşta yeniden denenir
  if (!navigator.wakeLock) return sayAwake('video ' + (awake.paused ? 'durdu' : 'oynuyor'));
  if (lock && !lock.released) return sayAwake('kilit alındı');
  navigator.wakeLock.request('screen').then(l => { lock = l; sayAwake('kilit alındı'); }).catch(e => sayAwake('kilit reddedildi: ' + e.message));
}
document.addEventListener('visibilitychange', keepAwake);
document.addEventListener('pointerdown', keepAwake);
setInterval(keepAwake, 5000);
$('secure').onclick = () => sheet('Tablet ekranı açık kalsın',
  el('p', { textContent: 'Chrome "Bağlantınız gizli değil" diyecek. Gelişmiş\'e, sonra "siteye ilerle" bağlantısına dokunun. Sertifikayı kendi bilgisayarınız ürettiği için bu uyarı normaldir.' }),
  el('button', { className: 'btn main', textContent: 'Güvenli adrese geç', onclick: () => { location.href = `https://${location.host}/#k=${token}`; } }));
keepAwake();

// ---------- Hızlı işlemler ----------
const wait = m => m < 60 ? m + ' dk' : `${Math.floor(m / 60)} sa` + (m % 60 ? ` ${m % 60} dk` : '');
function pickOff() {
  const pick = (text, v, cls = 'btn') => el('button', { className: cls, textContent: text, onclick: () => { cmd('off', { v }); $('sheet').close(); } });
  const on = S.off.left !== null;
  sheet(on ? `Bilgisayar ${wait(Math.ceil(S.off.left / 60))} sonra kapanacak` : 'Bilgisayar ne zaman kapansın?',
    el('div', { className: 'times' }, ...[15, 30, 45, 60, 90, 120].map(m => pick(wait(m) + ' sonra', m * 60))), ...(on ? [pick('Kapatmayı iptal et', 0, 'btn main')] : []));
}
const ACTIONS = [
  { id: 'windows', c: '#1f9d55', icon: 'hide', name: 'Pencereleri gizle', run: () => cmd('windows') },
  { id: 'power', pair: true, c: '#cf3b36', icon: 'power', name: 'Kapat', run: () => cmd('off', { v: 10 }) },
  { id: 'timer', pair: true, c: '#d9731a', icon: 'timer', name: 'Süreli kapat', run: pickOff },
  { id: 'dark', c: '#6a4ce2', icon: 'moon', name: 'Karanlık mod', run: () => cmd('dark') },
  { id: 'off', c: '#2370cd', icon: 'screen', name: 'Ekranı kapat', run: () => cmd('screenOff') },
  { id: 'shot', c: '#0b8f83', icon: 'shot', name: 'Ekran görüntüsü', run: () => cmd('screenshot') },
  { id: 'desk', c: '#565c66', icon: 'desk', name: 'Masaüstü', run: () => cmd('desktop') },
  { id: 'lock', c: '#565c66', icon: 'lock', name: 'Kilitle', run: () => cmd('lock') },
];
let pair = null;      // yan yana iki tuşlu hücre
for (const a of ACTIONS) {
  const ic = el('span', { className: 'ic' }, icon(a.icon));
  ic.style.setProperty('--c', a.c);
  a.name_ = el('span', { textContent: a.name });
  a.sub = el('span', { className: 'sub' });
  a.btn = el('button', { onclick: a.run }, ic, el('span', {}, a.name_, a.sub));
  a.use = ic.querySelector('use');
  if (!a.pair) $('actions').append(a.btn);
  else { if (!pair) $('actions').append(pair = el('div', { className: 'pair' })); pair.append(a.btn); }
}
const act = id => ACTIONS.find(a => a.id === id);

// ---------- Çizim ----------
const WMO = c => c === 0 ? 'Açık' : c <= 2 ? 'Parçalı bulutlu' : c === 3 ? 'Bulutlu' : c <= 48 ? 'Sisli' : c <= 57 ? 'Çisenti' : c <= 67 ? 'Yağmurlu' : c <= 77 ? 'Karlı' : c <= 82 ? 'Sağanak' : c <= 86 ? 'Kar sağanağı' : 'Fırtınalı';
const sky = c => c === 0 ? 'sun' : c <= 2 ? 'part' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 86 ? 'snow' : 'storm';
const shortCpu = s => s.replace(/\(R\)|\(TM\)|CPU|Processor|\d+th Gen|Intel|AMD|@.*$/gi, '').replace(/\s+/g, ' ').trim();
const shortGpu = s => s.replace(/\(R\)|\(TM\)|NVIDIA|GeForce|AMD|Intel/gi, '').replace(/\s+/g, ' ').trim();
const num = n => n.toLocaleString('tr-TR');
let scene = null;  // hava sahnesi; hava değişince yeniden kurulur
let hold = {};    // sürüklerken sunucudan gelen eski değer çubuğu geri çekmesin
const held = k => Date.now() < (hold[k] || 0);

// İşlemci ya da RAM'e dokununca açılan ilk 10 listesi; açıkken canlı yenilenir
const topText = { cpu: v => '%' + num(v), ram: v => v >= 1000 ? num(Math.round(v / 102.4) / 10) + ' GB' : v + ' MB' };
const topBox = el('ol', { className: 'top10' });
let topKind = 'cpu';
function drawTop() {
  const list = S.top ? S.top[topKind] : [], max = Math.max(...list.map(a => a.v), 0.1);
  topBox.replaceChildren(...list.map(a => { const li = el('li', {}, el('span', { textContent: a.name }), el('b', { textContent: topText[topKind](a.v) })); li.style.setProperty('--w', a.v / max * 100 + '%'); return li; }));
}
function openTop(kind) {
  topKind = kind; drawTop();
  sheet(kind === 'cpu' ? 'İşlemciyi en çok kullanan 10 uygulama' : 'RAM\'i en çok kullanan 10 uygulama', topBox, el('button', { className: 'btn main', textContent: 'Tamam', onclick: () => $('sheet').close() }));
}

const render = {
  usage() {
    const now = Date.now(), names = { five_hour: '5 saatlik', seven_day: 'Haftalık' };
    const span = ms => { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d} gün ${h % 24} sa` : h ? `${h} sa ${m % 60} dk` : `${m} dk`; };
    const head = (t, at) => { const age = at ? now - Date.parse(at) : 0; return el('div', { className: 'useHead' }, el('b', {}, logo(t), t), el('span', { className: 'sub', textContent: age > 600000 ? span(age) + ' önce' : '' })); };
    // Logo, bilgisayarda kurulu programın kendi simgesidir
    const logo = t => { const app = (S.apps || []).find(x => x.name.toLowerCase() === t.toLowerCase()); return app ? el('img', { alt: '', src: `/icon?id=${encodeURIComponent(app.id)}&k=${token}` }) : ''; };
    const order = ws => ws.filter(w => names[w.kind]).sort((a, b) => a.kind < b.kind ? -1 : 1);
    const row = w => {
      const left = w.resetsAt ? Date.parse(w.resetsAt) - now : null, over = left !== null && left <= 0;      // süresi dolan pencere sıfırlanmıştır
      const v = over ? 0 : w.used, fill = el('i'), bar = el('div', { className: 'meter' }, fill);
      fill.style.width = Math.min(100, v) + '%';
      return el('div', { className: 'use' + (v >= 95 ? ' full' : v >= 80 ? ' warn' : '') }, el('span', { textContent: names[w.kind] }), el('b', { textContent: '%' + num(Math.round(v)) }), bar,
        el('span', { className: 'sub', textContent: over ? 'Sıfırlandı' : v === 0 ? 'Kullanılmadı' : [w.group, left === null ? '' : span(left) + ' kaldı'].filter(Boolean).join(' · ') }));
    };
    const u = S.usage, a = S.agy;
    $('useClaude').replaceChildren(head('Claude', u?.at), ...(u ? order(u.windows).map(row) : [el('span', { className: 'sub', textContent: 'Claude Code çalışınca gelir' })]));
    $('useAgy').hidden = !a;
    if (!a) return;
    // Her süre için en dolu model grubu gösterilir; hangisi olduğu altında yazar
    const top = {};
    for (const g of a.groups) for (const w of g.windows) if (!top[w.kind] || w.used > top[w.kind].used) top[w.kind] = { ...w, group: g.name };
    const rows = order(Object.values(top)).map(row);
    $('useAgy').replaceChildren(head('Antigravity', a.at), ...(rows.length ? rows : [el('span', { className: 'sub', textContent: 'Kota okunamadı' })]));
  },
  agy() { render.usage(); },
  fx() {
    const f = S.fx, g = S.gold, two = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    if (!f && !g) { $('tab-fx').replaceChildren(el('div', {}, el('span', { className: 'sub', textContent: 'Kur bekleniyor' }))); return; }
    const box = (c, sign, name, value, p) => el('div', { className: 'fx' },
      el('span', { className: 'who' }, el('img', { src: `/flag-${c}.svg`, alt: '' }), el('i', { textContent: sign })),
      el('b', { textContent: name }), el('span', { className: 'rate', textContent: value }),
      el('span', { className: 'sub', textContent: p === null ? '' : Math.abs(p) < 0.005 ? 'Değişmedi' : (p > 0 ? '▲' : '▼') + ' %' + Math.abs(p).toLocaleString('tr-TR', two) }));
    const all = (f ? f.rates : []).filter(r => r.v).map(r => box(r.c, r.c === 'USD' ? '$' : '€', r.c === 'USD' ? 'Dolar' : 'Euro', r.v.toLocaleString('tr-TR', two), r.old ? (r.v - r.old) / r.old * 100 : null));
    if (g) {
      let q = false; try { q = !!g.quarter && localStorage.deckGold === 'quarter'; } catch {}
      const now = q ? g.quarter : g, b = box('XAU', q ? '¼' : 'gr', q ? 'Çeyrek' : 'Gram altın', Math.round(now.v).toLocaleString('tr-TR'), now.pct);
      if (g.quarter) { b.classList.add('tap'); b.setAttribute('role', 'button'); b.onclick = () => { try { localStorage.deckGold = q ? 'gram' : 'quarter'; } catch {} render.fx(); }; }
      all.push(b);
    }
    const at = g && g.at.match(/^\d+-(\d+)-(\d+) (\d+:\d+)/);
    $('tab-fx').replaceChildren(...all, el('span', { className: 'sub foot' },
      ...(f ? [el('span', { textContent: 'Döviz: Merkez Bankası satış, ' + f.date })] : []),
      ...(g ? [el('span', { textContent: 'Altın: Truncgil satış' + (at ? `, ${at[2]}.${at[1]} ${at[3]}` : '') })] : [])));
  },
  gold() { render.fx(); },
  disks() {
    if (!S.disks) return;
    $('disks').replaceChildren(el('b', { textContent: 'Diskte boş yer' }), ...S.disks.slice(0, 4).map(d => {
      const full = 100 - d.free / d.total * 100, fill = el('i'); fill.style.width = full + '%';
      return el('div', { className: 'use' + (full >= 95 ? ' full' : full >= 85 ? ' warn' : '') }, el('span', { textContent: d.name }), el('b', { textContent: num(d.free) + ' GB' }), el('div', { className: 'meter' }, fill));
    }));
  },
  city() { $('wCity').textContent = S.city.name; },
  weather() {
    const w = S.weather; if (!w) return;
    $('wTemp').textContent = w.temp + '°'; $('wDesc').textContent = WMO(w.code);
    $('wRange').textContent = `En çok ${w.max}°, en az ${w.min}°`;
    $('weather').className = 'card weather ' + sky(w.code) + (w.day ? '' : ' night');
    $('wDays').replaceChildren(...(w.days || []).map(d => {
      const svg = icon('sun'); useIcon(svg.firstChild, ''); svg.firstChild.setAttribute('href', '#w-' + sky(d.code));
      const e = el('span', { title: WMO(d.code) }, new Date(d.d + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'short' }), svg, el('b', { textContent: d.max + '°' }), el('i', { textContent: d.min + '°' }));
      return e;
    }));
    scene = null;
  },
  mic() {
    const m = S.mic; if (!m) return;
    $('mic').setAttribute('aria-checked', m.present && !m.muted);
    $('micText').textContent = !m.present ? 'Bulunamadı' : m.muted ? 'Kapalı' : 'Açık';
    useIcon($('micIcon').firstChild, m.present && !m.muted ? 'mic' : 'micoff');
  },
  desk() {
    const d = S.desk; if (!d) return;
    const w = act('windows'), n = act('dark');
    w.name_.textContent = d.hidden ? 'Geri getir' : 'Pencereleri gizle';
    w.sub.textContent = d.hidden ? `${d.hidden} pencere gizli` : '';
    useIcon(w.use, d.hidden ? 'show' : 'hide'); w.btn.classList.toggle('on', !!d.hidden);
    n.sub.textContent = d.dark ? 'Açık' : 'Kapalı'; n.btn.classList.toggle('on', d.dark);
  },
  off() {
    const left = S.off.left, t = act('timer');
    t.name_.textContent = left === null ? 'Süreli kapat' : left > 60 ? wait(left / 60) + ' kaldı' : left + ' sn kaldı';
    t.btn.classList.toggle('on', left !== null);
    $('count').hidden = left === null || left > 60;
    if (!$('count').hidden && $('sheet').open) $('sheet').close();      // açık pencere İptal tuşunu örtmesin
    $('countN').textContent = left ?? '';
  },
  system() {
    const s = S.system; if (!s) return;
    $('cpuSub').textContent = shortCpu(s.cpu);
    render.link();
  },
  link() { $('link').textContent = (S.link !== 'usb' ? 'Wi-Fi' : /Windows/.test(navigator.userAgent) ? 'Bu bilgisayar' : 'USB') + (S.system ? ' · ' + S.system.host : ''); },
  stats() {
    const s = S.stats; if (!s) return;
    const speed = b => b >= 1048576 ? num(Math.round(b / 104857.6) / 10) + ' MB/sn' : num(Math.round(b / 1024)) + ' KB/sn';
    if (s.down != null) { $('netDown').textContent = speed(s.down); $('netUp').textContent = speed(s.up); }
    if (S.boot) { const h = Math.floor((Date.now() - S.boot) / 3600000), d = Math.floor(h / 24); $('upFor').textContent = d ? `${d} gün ${h % 24} sa` : `${h} saat`; }
    $('cpu').textContent = s.cpu; $('gpu').textContent = s.gpu; $('ram').textContent = s.ram;
    $('gpuSub').textContent = shortGpu(S.system ? S.system.gpu : '') + (s.temp == null ? '' : `, ${s.temp}°C`);
    $('ramSub').textContent = `${num(s.ramUsed)} / ${num(Math.round(s.ramTotal))} GB`;
  },
  top() {
    if (!S.top) return;
    const rows = (id, list, f) => $(id).replaceChildren(...list.map(a => { const li = el('li', { title: a.name }, el('span', { textContent: a.name }), el('span', { textContent: f(a.v) })); return li; }));
    rows('cpuTop', S.top.cpu.slice(0, 3), topText.cpu);
    rows('ramTop', S.top.ram.slice(0, 3), topText.ram);
    if ($('sheet').open && topBox.isConnected) drawTop();
  },
  media() {
    const m = S.media; if (!m) return;
    $('track').textContent = [m.title.split('\n')[0], m.artist].filter(Boolean).join(' · ') || 'Çalan bir şey yok';
    useIcon($('playIcon'), m.playing ? 'pause' : 'play');
    $('playText').textContent = m.playing ? 'Durdur' : 'Oynat';
  },
  audio() {
    const a = S.audio; if (!a) return;
    if (!held('vol')) showVol(a.volume);
    $('dial').classList.toggle('muted', a.muted);
    $('volText').textContent = a.muted ? 'kapalı' : 'açık';
    const [, out, card] = a.device.match(/^(.*?)\s*\((.*)\)$/) || [0, a.device || 'Hoparlör', a.device ? '' : 'Bulunamadı'];
    $('deviceName').textContent = out; $('deviceSub').textContent = card;
  },
  chrome() {
    const list = S.chrome || [], n = list.reduce((a, w) => a + Math.max(0, w.tabs), 0);
    $('chromeSum').textContent = list.length ? `${n} sekme` : '';
    $('chromeList').replaceChildren(...(list.length ? list.map(w => {
      const b = el('button', { className: (w.front ? 'front ' : '') + (w.min ? 'min' : ''), onclick: () => cmd('chrome', { id: w.id }) },
        el('span', { className: 'name', textContent: w.title.replace(/ [-–—] Google Chrome.*$/, '') }));
      if (w.tabs > 0) b.append(el('span', { className: 'n' }, el('b', { textContent: w.tabs }), 'sekme'));
      return b;
    }) : [el('span', { className: 'empty', textContent: 'Chrome açık değil' })]));
  },
  apps() { appList(); slotApps(); render.usage(); }, pins() { appList(); slotApps(); },
  clip() { clips(); },
};

// ---------- Saat ----------
function tick() {
  const n = new Date();
  $('time').textContent = n.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  $('date').textContent = n.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
}
tick(); setInterval(tick, 1000);
setInterval(() => render.usage(), 30000);

// ---------- Hava sahnesi ----------
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
function buildScene(w, h) {
  const kind = sky(S.weather.code), night = !S.weather.day, many = (n, f) => Array.from({ length: n }, f);
  const puff = () => ({ x: rnd(-.1, 1) * w, y: rnd(.08, .4) * h, r: rnd(.12, .2) * h, v: rnd(3, 8) });
  return { kind, night, w, h,
    stars: night && kind !== 'rain' && kind !== 'storm' ? many(28, () => ({ x: rnd(0, w), y: rnd(0, h * .7), p: rnd(0, 6) })) : [],
    clouds: many({ part: 2, cloud: 5, rain: 4, storm: 5, snow: 3 }[kind] || 0, puff),
    drops: many({ rain: 60, storm: 75 }[kind] || 0, () => ({ x: rnd(0, w * 1.2), y: rnd(0, h), v: rnd(300, 480), l: rnd(8, 15) })),
    flakes: many(kind === 'snow' ? 45 : 0, () => ({ x: rnd(0, w), y: rnd(0, h), v: rnd(14, 34), r: rnd(1.2, 2.8), p: rnd(0, 6) })),
    bands: many(kind === 'fog' ? 5 : 0, (_, i) => ({ y: h * (.1 + i * .17), v: rnd(.15, .4), p: rnd(0, 6) })) };
}
function paintSky(t, dt) {
  const c = $('sky'), w = c.clientWidth, h = c.clientHeight, r = devicePixelRatio || 1;
  if (!w || !S.weather) return;
  if (!scene || scene.w !== w || scene.h !== h) { c.width = w * r; c.height = h * r; scene = buildScene(w, h); }
  const g = c.getContext('2d'), s = scene;
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  for (const p of s.stars) { g.fillStyle = `rgba(255,255,255,${.45 + .4 * Math.sin(t + p.p)})`; g.fillRect(p.x, p.y, 1.8, 1.8); }
  if (s.kind === 'sun' || s.kind === 'part') {
    const x = w * .84, y = h * .22, R = h * .13;
    if (s.night) {
      g.save(); g.fillStyle = '#f4efd2'; g.shadowColor = '#f4efd2'; g.shadowBlur = 18 * r;
      g.beginPath(); g.arc(x, y, R, .6, 4.1); g.arc(x + R * .5, y - R * .32, R * .92, 3.75, .95, true); g.fill(); g.restore();
    } else {
      const glow = g.createRadialGradient(x, y, R * .5, x, y, R * 4);
      glow.addColorStop(0, 'rgba(255,214,90,.75)'); glow.addColorStop(1, 'rgba(255,214,90,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,220,110,.85)'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * .12, k = R * (1.62 + .12 * Math.sin(t * 1.5 + i)); g.beginPath(); g.moveTo(x + Math.cos(a) * R * 1.3, y + Math.sin(a) * R * 1.3); g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); g.stroke(); }
      g.fillStyle = '#ffd043'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    }
  }
  g.beginPath();      // tek yol: üst üste binen bulutlar koyulaşıp yazıyı zorlaştırmasın
  for (const p of s.clouds) {
    p.x += p.v * dt; if (p.x - p.r * 2.6 > w) p.x = -p.r * 2.6;
    for (const [dx, dy, k] of [[-1.3, .25, .7], [-.45, -.2, 1], [.6, -.05, .85], [1.4, .3, .6]]) { g.moveTo(p.x + dx * p.r + k * p.r, p.y + dy * p.r); g.arc(p.x + dx * p.r, p.y + dy * p.r, k * p.r, 0, 7); }
  }
  g.fillStyle = `rgba(255,255,255,${s.night ? .11 : .2})`; g.fill();
  if (s.drops.length) {
    g.strokeStyle = 'rgba(170,215,255,.6)'; g.lineWidth = 1.5; g.beginPath();
    for (const p of s.drops) { p.y += p.v * dt; p.x -= p.v * .18 * dt; if (p.y > h) { p.y = -p.l; p.x = rnd(0, w * 1.2); } g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * .18, p.y + p.l); }
    g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,.85)';
  for (const p of s.flakes) { p.y += p.v * dt; if (p.y > h) { p.y = -3; p.x = rnd(0, w); } g.beginPath(); g.arc(p.x + Math.sin(t + p.p) * 6, p.y, p.r, 0, 7); g.fill(); }
  for (const p of s.bands) { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.roundRect(w * (.05 + .12 * Math.sin(t * p.v + p.p)), p.y, w * .85, h * .09, h * .045); g.fill(); }
  if (s.kind === 'storm') {      // birkaç saniyede bir yumuşak şimşek
    const k = t % 7;
    if (k < .5) {
      const a = 1 - k / .5, x = w * .8;
      g.fillStyle = `rgba(220,215,255,${a * .16})`; g.fillRect(0, 0, w, h);
      g.strokeStyle = `rgba(255,226,120,${a})`; g.lineWidth = 3; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x, h * .1); g.lineTo(x - h * .09, h * .3); g.lineTo(x + h * .02, h * .3); g.lineTo(x - h * .07, h * .52); g.stroke();
    }
  }
}
let skyT = 0;
setInterval(() => {      // saniyede 20 kare: göze akıcı, tablete hafif
  if (document.hidden || !$('home').classList.contains('on') || (calm && scene && scene.w === $('sky').clientWidth && scene.h === $('sky').clientHeight)) { skyT = 0; return; }
  const n = performance.now() / 1000; paintSky(n, skyT ? Math.min(.1, n - skyT) : 0); skyT = n;
}, 50);

// ---------- Kullanım grafiği ----------
let hover = null;
function draw() {
  const c = $('chart'), w = c.clientWidth, h = c.clientHeight, r = devicePixelRatio || 1;
  if (!w || !h) return;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const g = c.getContext('2d');
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  const right = w - 34, y = v => 5 + (h - 10) * (1 - v / 100), x = i => right - (samples.length - 1 - i) * right / 119;
  g.font = '11px Roboto,"Segoe UI",sans-serif'; g.fillStyle = '#9ba1ab'; g.strokeStyle = '#2c3037'; g.lineWidth = 1; g.textBaseline = 'middle';
  for (const v of [0, 50, 100]) {
    const yy = Math.round(y(v)) + .5;
    g.beginPath(); g.moveTo(0, yy); g.lineTo(right, yy); g.stroke();
    g.fillText('%' + v, right + 6, Math.min(h - 6, Math.max(7, yy)));
  }
  g.lineWidth = 2; g.lineJoin = 'round';
  [[1, '#d95926'], [0, '#3987e5']].forEach(([k, col]) => {
    g.strokeStyle = col; g.beginPath();
    samples.forEach((s, i) => i ? g.lineTo(x(i), y(s[k])) : g.moveTo(x(i), y(s[k])));
    g.stroke();
  });
  const tip = $('tip');
  const i = hover == null || !samples.length ? -1 : Math.max(0, Math.min(samples.length - 1, Math.round(samples.length - 1 - (right - hover) * 119 / right)));
  tip.hidden = i < 0;
  if (i < 0) return;
  g.strokeStyle = '#9ba1ab'; g.lineWidth = 1; g.beginPath(); g.moveTo(x(i), 0); g.lineTo(x(i), h); g.stroke();
  const ago = samples.length - 1 - i;
  tip.textContent = `${ago ? ago + ' sn önce' : 'Şimdi'}: işlemci %${samples[i][0]}, ekran kartı %${samples[i][1]}`;
  tip.style.left = Math.max(0, Math.min(w - tip.offsetWidth, x(i) - tip.offsetWidth / 2)) + 'px';
}
const plot = document.querySelector('.plot');
plot.onpointerdown = plot.onpointermove = e => { hover = e.clientX - plot.getBoundingClientRect().left; draw(); };
plot.onpointerleave = plot.onpointerup = plot.onpointercancel = () => { hover = null; draw(); };
new ResizeObserver(draw).observe(plot);

// ---------- Ses ----------
// Saniyede en çok ~30 mesaj; son değer mutlaka gider
function throttled(fn) {
  let t = 0, next = null;
  return (...a) => { next = a; if (t) return; const go = () => { if (!next) { t = 0; return; } fn(...next); next = null; t = setTimeout(go, 33); }; go(); };
}
const sendVol = throttled(v => cmd('volume', { v }));
let vol = 0;
function showVol(v) {
  vol = v;
  const n = Math.round(v);
  $('vol').textContent = n;
  $('arc').style.strokeDasharray = `${v} 200`;
  $('knob').style.transform = `rotate(${-135 + v * 2.7}deg)`;
  $('dial').setAttribute('aria-valuenow', n);
}
function changeVol(v) { hold.vol = Date.now() + 900; showVol(Math.max(0, Math.min(100, v))); sendVol(Math.round(vol)); }

const dial = $('dial');
let turn = null, turned = 0;
const angle = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
dial.onpointerdown = e => { turn = angle(e); turned = 0; };
dial.onpointermove = e => {
  if (turn == null) return;
  const a = angle(e), d = ((a - turn + 540) % 360) - 180;
  turn = a; turned += Math.abs(d);
  if (turned < 4) return;
  if (!dial.hasPointerCapture(e.pointerId)) dial.setPointerCapture(e.pointerId);
  changeVol(vol + d / 2.7);
};
dial.onpointerup = dial.onpointercancel = () => { turn = null; };
dial.onkeydown = e => { const d = { ArrowUp: 2, ArrowRight: 2, ArrowDown: -2, ArrowLeft: -2 }[e.key]; if (d) { e.preventDefault(); changeVol(vol + d); } };
dial.onwheel = e => changeVol(vol - Math.sign(e.deltaY) * 2);
$('muteBtn').onclick = () => { if (turned < 4) cmd('mute', { v: !S.audio.muted }); turned = 0; };
$('mic').onclick = () => { if (S.mic && S.mic.present) cmd('mic', { v: !S.mic.muted }); };
$('device').onclick = () => sheet('Ses nereden çıksın?', ...S.devices.map(d =>
  el('button', { className: 'btn', textContent: (d.id === S.audio.deviceId ? '✓ ' : '') + d.name, onclick: () => { cmd('device', { id: d.id }); $('sheet').close(); } })));

document.querySelectorAll('[data-media]').forEach(b => { b.onclick = () => cmd('media', { a: b.dataset.media }); });

// ---------- Değiştirilebilir kart: Müzik, Uygulamalar, Pano ----------
function pickSlot(name) {
  document.querySelectorAll('[data-slot]').forEach(b => { b.classList.toggle('on', b.dataset.slot === name); b.setAttribute('aria-pressed', b.dataset.slot === name); });
  document.querySelectorAll('.slot').forEach(s => { s.hidden = s.id !== 'slot-' + name; });
  $('track').hidden = name !== 'music';
}
function showTab(name) {
  document.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === name); b.setAttribute('aria-pressed', b.dataset.tab === name); });
  document.querySelectorAll('#info .pane').forEach(p => p.classList.toggle('off', p.id !== 'tab-' + name));
  $('chromeSum').hidden = name !== 'chrome';
}
$('tabs').onclick = e => { const n = e.target.dataset.tab; if (n) { showTab(n); try { localStorage.deckTab = n; } catch {} } };
{ let n = null; try { n = localStorage.deckTab; } catch {} showTab(['chrome', 'fx', 'sys'].includes(n) ? n : 'chrome'); }
$('slots').onclick = e => {
  const n = e.target.dataset.slot; if (!n) return;
  pickSlot(n);
  try { localStorage.deckSlot = n; } catch {}
};
{ let n = null; try { n = localStorage.deckSlot; } catch {} pickSlot(['music', 'apps', 'clip'].includes(n) ? n : 'music'); }

function slotApps() {
  const fav = (S.pins || []).map(id => (S.apps || []).find(a => a.id === id)).filter(Boolean);
  const edit = el('button', { onclick: () => document.querySelector('[data-page=apps]').click() }, icon('pin'), el('span', { textContent: fav.length ? 'Düzenle' : 'Favori seç' }));
  $('slot-apps').replaceChildren(...fav.map(a => {
    const img = el('img', { alt: '', src: `/icon?id=${encodeURIComponent(a.id)}&k=${token}` });
    img.onerror = () => { img.style.visibility = 'hidden'; };
    return el('button', { onclick: () => { cmd('launch', { id: a.id }); toast(a.name + ' açılıyor'); } }, img, el('span', { textContent: a.name }));
  }), edit, ...(fav.length ? [] : [el('span', { className: 'empty', textContent: 'Uygulamalar sayfasında yıldızladıklarınız burada durur' })]));
}

document.querySelectorAll('[data-key]').forEach(b => { b.onclick = () => cmd('keys', { v: b.dataset.key }); });
function clips() {
  const c = S.clip; if (!c) return;
  const out = c.other ? [el('span', { className: 'other', textContent: 'Panoda: ' + c.other })] : [];
  for (const i of c.items) out.push(el('button', { className: i.id === c.current ? 'on' : '', onclick: () => { cmd('clipSet', { id: i.id }); toast('Panoya alındı, Yapıştır’a dokunun'); } }, el('span', { textContent: i.text })));
  if (c.items.length) out.push(el('button', { className: 'clear', textContent: 'Temizle', onclick: () => cmd('clipClear') }));
  $('clips').replaceChildren(...(out.length ? out : [el('span', { className: 'empty', textContent: 'Kopyaladığınız metinler burada görünür' })]));
}

$('weather').onclick = () => {
  const i = el('input', { value: S.city.name, autocomplete: 'off' }); i.setAttribute('aria-label', 'Şehir');
  const go = () => { cmd('city', { v: i.value }); $('sheet').close(); };
  i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  sheet('Hava durumu şehri', i, el('button', { className: 'btn main', textContent: 'Kaydet', onclick: go }));
};
$('cpuTile').onclick = () => openTop('cpu');
$('ramTile').onclick = () => openTop('ram');
$('ramFree').onclick = e => { e.stopPropagation(); cmd('ramFree'); toast('RAM boşaltılıyor'); };
$('countStop').onclick = () => cmd('off', { v: 0 });

// ---------- Uygulamalar ----------
function appList() {
  const q = $('appSearch').value.toLocaleLowerCase('tr').trim();
  const all = (S.apps || []).filter(a => a.name.toLocaleLowerCase('tr').includes(q));
  const pins = S.pins || [];
  const grid = list => el('div', { className: 'agrid' }, ...list.map(a => {
    const img = el('img', { loading: 'lazy', alt: '', src: `/icon?id=${encodeURIComponent(a.id)}&k=${token}` });
    img.onerror = () => { img.style.visibility = 'hidden'; };
    const star = el('button', { className: 'star', onclick: () => cmd('pin', { id: a.id }) }, icon('pin'));
    star.setAttribute('aria-pressed', pins.includes(a.id)); star.setAttribute('aria-label', a.name + ' favori');
    return el('div', { className: 'app' }, el('button', { className: 'go', onclick: () => { cmd('launch', { id: a.id }); toast(a.name + ' açılıyor'); } }, img, el('span', { textContent: a.name })), star);
  }));
  const fav = all.filter(a => pins.includes(a.id));
  const out = [];
  if (fav.length) out.push(el('h2', { textContent: 'Favoriler' }), grid(fav));
  else if (!q) out.push(el('h2', { textContent: 'Yıldıza dokunduğunuz uygulamalar burada, en üstte durur' }));
  out.push(el('h2', { textContent: all.length ? 'Tüm uygulamalar' : 'Sonuç yok' }), grid(all.filter(a => !pins.includes(a.id))));
  const top = $('appList').scrollTop;
  $('appList').replaceChildren(...out);
  $('appList').scrollTop = top;
}
$('appSearch').oninput = appList;

// ---------- Fare ----------
const pad = $('pad'), touches = new Map();
let mv = { x: 0, y: 0 }, wh = 0, raf = 0, startT = 0, moved = 0, maxTouch = 0, lastTap = 0, dragging = false;
function flush() {
  raf = 0;
  const x = Math.trunc(mv.x), y = Math.trunc(mv.y), w = Math.trunc(wh);
  if (x || y) { cmd('move', { x, y }); mv.x -= x; mv.y -= y; }
  if (w) { cmd('wheel', { y: w }); wh -= w; }
}
pad.onpointerdown = e => {
  pad.setPointerCapture(e.pointerId); pad.classList.add('used');
  if (!touches.size) {
    startT = Date.now(); moved = 0; maxTouch = 0;
    if (startT - lastTap < 280) { dragging = true; cmd('button', { b: 'left', a: 'down' }); }
  }
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  maxTouch = Math.max(maxTouch, touches.size);
};
pad.onpointermove = e => {
  const p = touches.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (touches.size === 1 && maxTouch === 1) { const k = 1.3 + Math.min(2.2, Math.hypot(dx, dy) / 14); mv.x += dx * k; mv.y += dy * k; }
  else if (touches.size === 2) wh += dy * 2;
  if (!raf) raf = requestAnimationFrame(flush);
};
pad.onpointerup = pad.onpointercancel = e => {
  if (!touches.delete(e.pointerId) || touches.size) return;
  const tap = e.type === 'pointerup' && moved < 12 && Date.now() - startT < 260;
  if (dragging) { dragging = false; lastTap = 0; cmd('button', { b: 'left', a: 'up' }); if (tap) cmd('button', { b: 'left' }); }
  else if (tap) { cmd('button', { b: maxTouch > 1 ? 'right' : 'left' }); lastTap = maxTouch > 1 ? 0 : Date.now(); }
};
document.querySelectorAll('[data-mb]').forEach(b => {
  let down = false;
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); down = true; b.classList.add('down'); cmd('button', { b: b.dataset.mb, a: 'down' }); };
  b.onpointerup = b.onpointercancel = () => { if (!down) return; down = false; b.classList.remove('down'); cmd('button', { b: b.dataset.mb, a: 'up' }); };
});
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });

// ---------- Klavye ----------
const keyBtn = ([name, k]) => el('button', { className: 'btn', textContent: name, onclick: () => cmd('keys', { v: k }) });
$('shortcuts').append(...[['Kopyala', 'ctrl+c'], ['Yapıştır', 'ctrl+v'], ['Kes', 'ctrl+x'], ['Geri al', 'ctrl+z'], ['Yinele', 'ctrl+y'], ['Tümünü seç', 'ctrl+a'], ['Kaydet', 'ctrl+s'], ['Pencere değiştir', 'alt+tab'], ['Görev görünümü', 'win+tab'], ['Dosya gezgini', 'win+e'], ['Pano geçmişi', 'win+v'], ['Sekmeyi kapat', 'ctrl+w']].map(keyBtn));
$('navkeys').append(...[['Önceki slayt', 'pageup'], ['Sonraki slayt', 'pagedown'], ['Sunumu başlat', 'f5'], ['Esc', 'esc'], ['Tam ekran (F11)', 'f11'], ['Enter', 'enter'], ['Sil', 'back'], ['Boşluk', 'space'], ['Sol', 'left'], ['Yukarı', 'up'], ['Aşağı', 'down'], ['Sağ', 'right']].map(keyBtn));
document.querySelector('[data-keys]').onclick = e => cmd('keys', { v: e.target.dataset.keys });
$('textForm').onsubmit = e => { e.preventDefault(); const v = $('text').value; if (!v) return; cmd('text', { v }); $('text').value = ''; toast('Bilgisayara yazıldı'); };

// ---------- Hesap makinesi ----------
// list: [sayı, işlem, sayı, işlem...]; cur: yazılmakta olan sayı; done: ekranda sonuç var
const calc = { list: [], cur: '0', done: false, past: [] };
const tidy = n => Number(n.toPrecision(12));      // 0,1 + 0,2 = 0,3 görünsün
const fmt = n => !isFinite(n) ? 'Tanımsız' : n !== 0 && (Math.abs(n) >= 1e13 || Math.abs(n) < 1e-9) ? n.toExponential(6).replace('.', ',') : n.toLocaleString('tr-TR', { maximumFractionDigits: 10 });
const typed = s => { const [a, b] = s.replace('-', '').split('.'); return (s[0] === '-' ? '-' : '') + BigInt(a).toLocaleString('tr-TR') + (b === undefined ? '' : ',' + b); };
const curText = () => /^-?\d+(\.\d*)?$/.test(calc.cur) ? typed(calc.cur) : fmt(Number(calc.cur));
function solve(list) {
  const out = [list[0]];
  for (let i = 1; i < list.length; i += 2) {      // önce çarpma ve bölme
    const op = list[i], n = list[i + 1];
    if (op === '×') out.push(out.pop() * n);
    else if (op === '÷') out.push(n === 0 ? NaN : out.pop() / n);
    else out.push(op, n);
  }
  let r = out[0];
  for (let i = 1; i < out.length; i += 2) r = out[i] === '+' ? r + out[i + 1] : r - out[i + 1];
  return tidy(r);
}
function calcKey(k) {
  const c = calc, bad = c.cur === 'NaN' || c.cur.includes('Infinity');
  if (k === 'C' || (bad && !/\d|,/.test(k))) Object.assign(c, { list: [], cur: '0', done: false });
  else if (/\d|,/.test(k)) {
    if (c.done || c.cur === '') { c.cur = '0'; c.done = false; }
    if (k === ',') { if (!c.cur.includes('.')) c.cur += '.'; }
    else if (c.cur.replace(/\D/g, '').length < 15) c.cur = c.cur === '0' ? k : c.cur === '-0' ? '-' + k : c.cur + k;
  } else if (k === '⌫') {
    if (c.done) { c.cur = '0'; c.done = false; }
    else if (c.cur === '') c.cur = String(c.list.splice(-2)[0]);      // son işlemi geri al
    else { c.cur = c.cur.slice(0, -1); if (!/\d/.test(c.cur)) c.cur = '0'; }
  } else if (k === '±') { if (c.cur !== '') { c.cur = c.cur[0] === '-' ? c.cur.slice(1) : '-' + c.cur; } }
  else if (k === '%') {
    if (c.cur !== '') {
      const op = c.list[c.list.length - 1];       // 200 + %10 = 220, 200 × %10 = 20
      const base = op === '+' || op === '−' ? solve(c.list.slice(0, -1)) : 1;
      c.cur = String(tidy(base * Number(c.cur) / 100)); c.done = true;
    }
  } else if (k === '=') {
    if (c.list.length) {
      const list = c.cur === '' ? c.list.slice(0, -1) : [...c.list, Number(c.cur)];
      const r = solve(list), text = list.map(x => typeof x === 'number' ? fmt(x) : x).join(' ');
      if (list.length > 1 && isFinite(r)) { c.past.unshift({ text, r }); c.past.length = Math.min(c.past.length, 30); }
      Object.assign(c, { list: [], cur: String(r), done: true, last: text + ' =' });
      return calcShow(c.last);
    }
  } else {
    if (c.cur === '') c.list[c.list.length - 1] = k;
    else c.list.push(Number(c.cur), k);
    c.cur = ''; c.done = false;
  }
  calcShow(c.list.map(x => typeof x === 'number' ? fmt(x) : x).join(' '));
}
function calcShow(expr) {
  const c = calc, out = $('calcOut');
  $('calcExpr').textContent = expr ? '\u200e' + expr + '\u200e' : '';
  out.textContent = c.cur === '' ? fmt(c.list[c.list.length - 2]) : curText();
  out.style.fontSize = ''; 
  const room = out.parentElement.clientWidth - 40;
  if (room > 0 && out.scrollWidth > room) out.style.fontSize = parseFloat(getComputedStyle(out).fontSize) * room / out.scrollWidth + 'px';
  $('calcPast').replaceChildren(...(c.past.length ? c.past.map(p => el('button', { onclick: () => { c.cur = String(p.r); c.done = true; calcShow(c.list.map(x => typeof x === 'number' ? fmt(x) : x).join(' ')); } },
    el('span', { className: 'sub', textContent: p.text + ' =' }), el('b', { textContent: fmt(p.r) }))) : [el('span', { className: 'sub', textContent: 'Sonuçlar burada durur; dokununca yeniden kullanılır.' })]));
}
const KEYNAMES = { 'C': 'Temizle', '⌫': 'Sil', '±': 'İşaret değiştir', '%': 'Yüzde', '÷': 'Böl', '×': 'Çarp', '−': 'Çıkar', '+': 'Topla', '=': 'Eşittir', ',': 'Virgül' };
for (const k of ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', ',', '=']) {
  const b = el('button', { textContent: k, onclick: () => calcKey(k), className: k === '=' ? 'eq' : '÷×−+'.includes(k) ? 'op' : 'C⌫%'.includes(k) ? 'fn' : '' });
  if (KEYNAMES[k]) b.setAttribute('aria-label', KEYNAMES[k]);
  $('calcKeys').append(b);
}
document.addEventListener('keydown', e => {
  if (!$('calc').classList.contains('on') || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = { '*': '×', '/': '÷', '-': '−', '.': ',', Enter: '=', Backspace: '⌫', Escape: 'C', Delete: 'C' }[e.key] || e.key;
  if (/^[\d,+%=×÷−⌫C]$/.test(k)) { e.preventDefault(); calcKey(k); }
});
calcShow('');

// ---------- Fotoğraf ----------
document.querySelectorAll('#photo input').forEach(i => {
  i.onchange = async () => {
    const files = [...i.files]; i.value = '';
    let ok = 0, why = '';
    for (const f of files) {
      $('upText').textContent = `Gönderiliyor: ${ok + 1} / ${files.length}`;
      try {
        const r = await fetch('/upload', { method: 'POST', headers: { 'X-Token': token, 'Content-Type': f.type }, body: f });
        if (r.ok) ok++; else why = await r.text();
      } catch { why = 'bağlantı koptu'; }
    }
    if (files.length) $('upText').textContent = ok === files.length ? `${ok} fotoğraf bilgisayara kaydedildi` : `${files.length} fotoğrafın ${ok} tanesi kaydedildi. Hata: ${why}`;
  };
});
$('openPhotos').onclick = () => cmd('openPhotos');

connect();
