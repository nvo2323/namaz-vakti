# Namaz Vakti GEN 10.3.12 — Kalite Kontrolü

## Yapılan değişiklikler
- Sıradaki vakit adı, geri sayım bölümünün üzerinde dinamik `nextPrayerLabel` alanında gösterilir.
- Yerel Risale okuyucu eklendi; kitap seçimi, TXT içe aktarma, IndexedDB saklama, yazı boyutu ayarı, seçilmiş kelime vurgulama ve sözlük açıklaması desteklenir.
- TXT içeriği `textContent` ve DOM düğümleri ile oluşturulur; HTML olarak çalıştırılmaz. Dosya uygulama sunucusuna, Supabase'e veya AI Worker'a gönderilmez.
- Yerel kitap metinlerini kaldırmak için onay istenir.
- Sürüm numaraları 10.3.12 olarak eşitlendi.

## Gerçekleştirilen kontroller
- `index.html` içindeki 4 JavaScript bloğunun `node --check` kontrolü: başarılı.
- `sw.js` `node --check` kontrolü: başarılı.
- HTML içinde 233 ID kontrol edildi; yinelenen ID yok.
- Beş kitabın uygulama içi açma düğmesi bulundu.
- `version.json`, `manifest.webmanifest`, uygulama sürümü ve servis çalışanı sürümü 10.3.12 ile eşleşiyor.
- ZIP arşiv doğrulaması: başarılı.

## Kapsam ve sınırlar
- Chromium ile tam tarayıcı etkileşim testi bu çalışma ortamında yönetici politikası nedeniyle başlatılamadı. Canlı sitede TXT içe aktarma, IndexedDB saklama, fare/dokunma sözlüğü ve PWA güncelleme akışı ayrıca kontrol edilmelidir.
- Tam Risale metinleri bu pakete gömülmemiştir. Yayın/çoğaltma izni doğrulanmadan telifli metin dağıtılmaz. Okuyucu yalnızca kullanıcının uygulamada kullanma yetkisi olan `.txt` dosyalarını yerelde açar.
- Bu sürümde sözlük anlamları Türkçe ve İngilizce sunulur; 60 dilin tamamı için kitap çevirisi veya tam sözlük çevirisi iddia edilmez.
