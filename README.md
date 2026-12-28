# Namaz Vakti Okul — Sürüm 10.1

## GitHub Pages'e yükleme
ZIP'i ayıkladıktan sonra içindeki şu dosyaları deponun ana dizinine yükleyin:

- `index.html`
- `sw.js`
- `manifest.webmanifest`
- `icon.svg`
- `icon-192.png`
- `icon-512.png`

`README.md` ve `KAYNAKLAR-VE-LISANSLAR.md` bilgilendirme dosyalarıdır; istenirse depoda tutulabilir.
Mevcut veritabanına veya Supabase tablolarına dokunulmaz. Dosyaları yüklerken depo içindeki ilgisiz dosyaları silmeyin.

## Uygulama içi güncelleme
Yeni bir sürümde hem `index.html` hem de `sw.js` güncellenmelidir. Yeni servis çalışanı yeni uygulama dosyalarını indirir ve hazır olduğunda uygulamada **Güncelleme var · Güncelle** düğmesini gösterir. Kullanıcı düğmeye bastığında yeni servis çalışanı etkinleşir ve açık uygulama sayfası bir kez yenilenir. Uygulama kaldırılmaz veya yeniden kurulmaz; PWA kurulumu cihazda kalır.

İlk kurulumda bekleyen eski servis çalışanı bulunmadığı için güncelleme düğmesi görünmez. Sonraki sürümlerde kullanıcı denetimli güncelleme görünür.

## Namaz bildirimleri
Bildirim izni kullanıcı tarafından düğmeye basılarak açılır. Öğle, İkindi, Akşam ve Yatsı vaktinden 10 dakika önce bildirim kontrol edilir; İmsak ve Güneş bu listede değildir. Mevcut zamanlayıcı site/PWA çalışırken kontrol yapar. Tarayıcı sekmesi veya uygulama tamamen kapalıyken bildirim garanti edilmez. Tam kapalıyken güvenilir bildirim için VAPID anahtarlı Web Push aboneliği ve sunucu taraflı zamanlanmış gönderim altyapısı ayrıca kurulmalıdır.

## Lisans ve kaynaklar
Üçüncü taraf kaynakların lisansları `KAYNAKLAR-VE-LISANSLAR.md` dosyasındadır. Supabase kullanıcı oturumu ve verileri bu dosya güncellemesi nedeniyle silinmez veya değiştirilmez.
