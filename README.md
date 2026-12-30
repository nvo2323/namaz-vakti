# Namaz Vakti GEN — Sürüm 10.3.5

Bu paket GitHub Pages ve PWA yayını için tam uygulama dosyalarını içerir.

## GitHub Pages'e yükleme

ZIP'i bilgisayarda ayıklayın ve içindeki dosyaları deponun `main` dalının kök dizinine yükleyin. Mevcut dosyaların yerini güncel dosyalar almalıdır. ZIP dosyasını tek başına depoya yüklemek yeterli değildir.

Paket; `index.html`, `sw.js`, `version.json`, `manifest.webmanifest`, uygulama ikonları, tema görselleri, 3B rehber görselleri ve kaynak/lisans notlarını içerir.

## Dil desteği

Dil seçimi 60 dile çıkarılmıştır. Bu sürümde tam arayüz metin çevirileri Türkçe ve İngilizce için etkindir. Diğer 58 dilin seçimi, yerel tarih biçimi ve sağdan-sola yazım desteği vardır; henüz çevrilmemiş arayüz metinleri Türkçe yedek metinle gösterilir. Tam çeviri paketleri tamamlanmadan bu diller için tam çeviri iddiasında bulunulmaz.

## Veriler ve güvenlik kapsamı

Supabase SQL, tablo, hesap veya kullanıcı kayıtlarında değişiklik yapılmaz. İstemci paketi, Supabase RLS/RPC yetkilerini kanıtlayamaz; bunlar Supabase Dashboard veya SQL Editor üzerinden ayrıca incelenmelidir. Uygulama paketi hiçbir EXE veya kurulum programı içermez.

## Test sınırı

HTML/JavaScript sözdizimi, JSON dosyaları, yerel dosya referansları ve ZIP bütünlüğü statik olarak kontrol edilir. Gerçek cihazlarda performans, PWA güncelleme davranışı ve Supabase RLS için yayın sonrası ayrıca test gerekir.

PWA kurulumu tarayıcı ve işletim sistemi desteğine bağlıdır. Bu paket Android için APK veya Windows için EXE değildir.

## Kalite ve güvenlik notu

Statik kontroller ve kapsam sınırları `KALITE-VE-GUVENLIK-RAPORU.md` dosyasında açıklanmıştır. Bu rapor sıfır açık garantisi değildir. Tarayıcı/PWA ve Supabase RLS/RPC testleri canlı ortamda ayrıca yapılmalıdır. Bu 10.3.5 paketi henüz GitHub deposuna yüklenmiş değildir.


10.3.5-r1 görünürlük düzeltmesi: ana sayfadaki mavi kapsül metinleri beyazdır; PWA önbellek adı güncellenmiştir.
