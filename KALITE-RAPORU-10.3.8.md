# Namaz Vakti GEN 10.3.8 — paket kontrolü

- Yayın dosyaları tek dal olan `main` dalının kök dizininde bulunur.
- Paket içinde `.github/workflows/static.yml` veya başka bir GitHub Actions iş akışı bulunmaz.
- Uygulama kök dizindeki `index.html` üzerinden açılır; ayrı `releases/` klasörü kullanılmaz.
- Yeni sürüm servis çalışanı tarafından arka planda indirilir; uygulamadaki **Güncellemeyi yükle** düğmesine basılana kadar mevcut sürüm çalışmaya devam eder.
- `SKIP_WAITING` mesajı yalnızca kullanıcı güncelleme düğmesine bastığında gönderilir.
- `version.json`, `manifest.webmanifest` ve servis çalışanı sürümü 10.3.8 ile eşleşir.
- Bu paketteki kontroller: ZIP bütünlüğü, JSON dosyalarının ayrıştırılması, JavaScript sözdizimi ve yerel dosya referansları.

Not: Gerçek GitHub Pages yayını ve Chrome/PWA güncelleme davranışı, dosyalar `main` dalına yüklendikten sonra tarayıcıda ayrıca doğrulanmalıdır.
