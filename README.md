# Tablet Deck

Tableti Windows bilgisayar için dokunmatik bir kontrol paneline çevirir. Tablete uygulama kurulmaz; panel tarayıcıda açılır, Wi-Fi veya USB kablosuyla çalışır.

![Ana ekran](docs/ana-ekran.png)

<sub>Ekran görüntülerindeki veriler ve uygulama simgeleri örnektir.</sub>

## Özellikler

- **Hızlı işlemler:** pencereleri gizleme ve geri getirme, masaüstü, karanlık mod, ekranı kapatma, ekran görüntüsü, kilitleme, kapatma ve süreli kapatma
- **Ses:** ses düzeyi, sessize alma, çıkış cihazı seçimi, mikrofonu açıp kapatma
- **Müzik:** önceki, oynat/durdur, sonraki; çalan parçanın adı
- **Sistem:** işlemci, ekran kartı ve RAM kullanımı, en çok kaynak kullanan uygulamalar, RAM boşaltma, internet hızı, disklerdeki boş yer
- **Uygulamalar:** bilgisayardaki uygulamaları arama, açma ve favorilere ekleme
- **Fare ve klavye:** dokunmatik yüzey, metin gönderme, kısayollar, sunum tuşları
- **Pano:** kopyalanan metinleri görme ve yeniden kullanma
- **Fotoğraf:** tabletten çekilen veya seçilen fotoğrafları bilgisayara gönderme
- **Bilgi kartları:** saat, hava durumu, döviz ve altın, açık Chrome pencereleri, Claude ve Antigravity kullanım kotası
- **Hesap makinesi**

| Uygulamalar | Klavye |
| --- | --- |
| ![Uygulamalar sayfası](docs/uygulamalar.png) | ![Klavye sayfası](docs/klavye.png) |

## Gereksinimler

- 64 bit Windows 10 veya 11 (.NET Framework 4 ile birlikte gelir)
- [Node.js](https://nodejs.org) (güncel LTS sürümü önerilir)
- Güncel bir tarayıcısı olan tablet; USB bağlantısı için Android tablet

## Kurulum

```powershell
git clone https://github.com/Emrelyus/Stream_Deck.git
cd Stream_Deck
.\baslat.cmd
```

`baslat.cmd` ilk çalıştırmada bağımlılıkları kurar, Windows yardımcı programını derler ve bağlantı sayfasını açar: <http://localhost:8765/pc>

## Tableti bağlama

### Wi-Fi

1. Tablet ile bilgisayarı aynı ağa bağlayın.
2. Bağlantı sayfasındaki QR kodu tabletin kamerasıyla okutun.
3. Tarayıcı "Bağlantınız gizli değil" derse **Gelişmiş**'e, sonra **siteye ilerle**'ye dokunun. Sertifikayı kendi bilgisayarınız ürettiği için bu uyarı beklenir.

QR kod okunmuyorsa sayfadaki adresi tarayıcıya yazın ve istenirse 6 haneli eşleştirme kodunu girin. Sayfa hiç açılmıyorsa `wifi-izni.cmd` dosyasını bir kez çalıştırın.

### USB (Android)

1. `usb-kur.cmd` dosyasını bir kez çalıştırın.
2. Tablette **Ayarlar › Tablet hakkında › Yapım numarası**'na 7 kez dokunun.
3. Geliştirici seçeneklerinden **USB hata ayıklama**'yı açın.
4. Kabloyu takıp tabletteki izin sorusunu onaylayın. Panel kendiliğinden açılır.

## Komut dosyaları

| Dosya | Ne yapar |
| --- | --- |
| `baslat.cmd` | Tablet Deck'i başlatır ve bağlantı sayfasını açar |
| `durdur.cmd` | Arka planda çalışan Tablet Deck'i kapatır |
| `otomatik-baslat.cmd` | Windows ile birlikte penceresiz başlatır. Kaldırmak için: `otomatik-baslat.cmd kaldir` |
| `yeniden-baslat.cmd` | Kapatıp penceresiz yeniden başlatır. Önce `otomatik-baslat.cmd` bir kez çalıştırılmış olmalıdır |
| `wifi-izni.cmd` | Güvenlik duvarında 8765 portunu yalnızca yerel ağa açar (yönetici izni ister) |
| `usb-kur.cmd` | USB bağlantısı için Google Platform Tools'u (adb) kurar |

## Ayarlar

`config.json` ilk çalıştırmada oluşur. Şehir ve favoriler panelden değiştirilir. Portu değiştirirseniz `durdur.cmd` ve `wifi-izni.cmd` içindeki 8765 değerini de güncelleyin.

Claude kotası, `claude-usage.json` dosyasını yazan ayrı bir Claude Code eklentisinden okunur; bu eklenti depoda yoktur. Antigravity kotası için bilgisayarda `agy` komut satırı aracı kurulu olmalıdır. Bunlar olmadan da panelin geri kalanı çalışır.

## Güvenlik

- Eşleşen bir cihaz bilgisayarı yönetebilir. Yalnızca güvendiğiniz ağlarda ve cihazlarda kullanın.
- `config.json` erişim anahtarını, `cert.json` sertifikanın özel anahtarını içerir. İkisini de paylaşmayın; `.gitignore` bunları depo dışında tutar.
- Bağlantı sayfasındaki QR kod da erişim anahtarını içerir, ekran görüntüsünü paylaşmayın.
- Eşleşmiş tüm cihazların erişimini kesmek için Tablet Deck'i kapatın, `config.json` içindeki `token` satırını silin ve yeniden başlatın.

## Proje yapısı

```text
server.js     HTTP/WebSocket sunucusu, eşleştirme, USB ve dış veriler
public/       Tablet arayüzü ve bağlantı sayfası
helper/       Windows işlemlerini yapan C# yardımcı programı
docs/         README görselleri
```

## Veri kaynakları

Hava durumu [Open-Meteo](https://open-meteo.com), döviz [TCMB](https://www.tcmb.gov.tr), altın [Truncgil Finans](https://finans.truncgil.com) üzerinden alınır.
