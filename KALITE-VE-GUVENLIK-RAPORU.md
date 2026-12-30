# Namaz Vakti GEN 10.3.5 — Statik Kalite ve Güvenlik Raporu

**Rapor tarihi:** 30 Aralık 2026  
**İncelenen temel:** Kullanıcının paylaşılan 10.3.4 tam ZIP paketi ve bu paketten hazırlanan 10.3.5 çalışma kopyası.

## Yapılan değişiklikler

- Varsayılan renk paleti mavi/lacivert/beyaz olarak güncellendi. Seçili kartlar ve koyu yüzeyler için beyaz metin kuralları eklendi; koyu modda Hicrî tarih yardımcı metinleri beyaza, açık modda laciverte alındı.
- Ana sayfaya beş hızlı erişim kartı eklendi: Ana Sayfa, Namazı Öğren, Hicri Takvim, Kıble Bul ve Takva Ligi. Bunlar alt navigasyon değil, sayfa açan kartlardır.
- Modern Hicrî tarih özeti, Miladî tarih ve ±1 gün kullanıcı düzeltmesi eklendi.
- Dil seçeneği 60 benzersiz dile çıkarıldı. RTL yönü Arapça, Farsça, Urduca, Peştuca ve İbranice için ayarlandı.
- Tam arayüz çeviri sözlüğü bu pakette yalnızca Türkçe ve İngilizce için etkin. Diğer 58 dil seçilebilir; eksik metinler Türkçe kalır. Bu, 60 dilde tam çeviri değildir ve tamamlanması gereken açık iştir.
- Dil MutationObserver sistemi tüm sayfayı her metin değişiminde tekrar taramak yerine değişen metin düğümlerini hedefler.
- Namaz geri sayımı için 3 yıllık veri dizisi her saniye tekrar sıralanmaz; olaylar veri yenilendiğinde bir kez hazırlanır ve sonraki vakit ikili aramayla bulunur.
- Görsel bulanıklık, hover hareketleri ve gereksiz animasyonlar azaltıldı. Hatırlatma kontrolü yalnızca görünür sekmede ve daha seyrek çalışır.
- Servis çalışanının önbelleği bilinen uygulama dosyalarıyla sınırlandı. Opsiyonel görseller kurulum başarısızlığına neden olmaz.
- Bildirim tıklamasının hedefi aynı site ve servis çalışanı kapsamıyla sınırlandı.
- Güncelleme sürümü öncelikle aktif servis çalışanından okunur. Eski servis çalışanı yanıt vermediğinde, mevcut proje önbelleği sürümleri kontrol edilerek eski yerel kayıt işaretinin güncellemeyi gizlemesi önlenir.
- Supabase JavaScript istemci kütüphanesi `@supabase/supabase-js@2.121.0` sürümüne sabitlendi.
- Haftalık vakit tablosuna eklenen değerler HTML içine yerleştirilmeden önce kaçış işleminden geçirilir.

## Statik doğrulama sonuçları

- `index.html` içindeki üç satır içi JavaScript bloğu `node --check` ile kontrol edildi: başarılı.
- `sw.js` `node --check` ile kontrol edildi: başarılı.
- `version.json` ve `manifest.webmanifest` JSON ayrıştırması: başarılı.
- `index.html`, `version.json`, `manifest.webmanifest` sürümleri `10.3.5`; servis çalışanı önbellek kimliği `namaz-vakti-gen-v10-3-5-shell` ile uyumlu.
- 60 dil kodu benzersiz ve erken dil algılama listesiyle aynı.
- Beş hızlı erişim kartının beş hedef bölümü mevcut.
- HTML'de yinelenen `id` tespit edilmedi.
- HTML ve servis çalışanı tarafından istenen yerel varlıkların tümü pakette mevcut.
- Pakette EXE/MSI/BAT/CMD/PowerShell kurulum dosyası bulunmuyor.
- `eval()`, `new Function()` ve `document.write()` kullanımı tespit edilmedi.
- `chrome.proxy` veya `chrome-proxy` referansı tespit edilmedi.
- Supabase CDN adresi sabit bir sürüme bağlı.
- Servis çalışanı sürüm mesajı ile sayfa tarafındaki sürüm sorgusu mevcut.

## Bu raporun kapsamadığı doğrulamalar

- Bu çalışma ortamında gerçek tarayıcı/PWA uçtan uca testi tamamlanamadı. Canlı sitede güncelleme kartının görünmesi, indirme, servis çalışanı etkinleştirme, otomatik yenileme ve mevcut uygulama verilerinin korunması yayın sonrası test edilmelidir.
- Supabase tablo RLS politikaları, RPC fonksiyon izinleri ve hesap erişim sınırları istemci kaynak kodundan doğrulanamaz. Supabase Dashboard/SQL Editor üzerinden kontrol edilmelidir.
- Bu rapor penetrasyon testi, zararlı yazılım laboratuvarı incelemesi veya sıfır güvenlik açığı garantisi değildir.
- İçerik Güvenlik Politikası (CSP) başlığı GitHub Pages yanıt başlıklarında sunucu tarafında uygulanmadığı için bu paket yalnızca bir HTML meta politikası ekleyerek tam CSP koruması sağladığını iddia etmez. CSP, mevcut satır içi kod ve harici kaynaklar için ayrı test edilerek dağıtım katmanında yapılandırılmalıdır.

## Yayınlama notu

Bu klasör 10.3.5 çalışma paketidir; henüz GitHub deposuna yüklenmiş/commit edilmiş değildir. ZIP'i tek başına depoya koymak yerine içindeki dosyalar `main` dalının köküne yüklenmelidir. Tam 60 dil çevirileri tamamlanmadan bu sürüm, tam çok dilli sürüm olarak tanıtılmamalıdır.


## 10.3.5-r1 metin kontrast düzeltmesi
- Ana sayfa hero bölümündeki `.app-chip` metni tüm temalarda beyaz olarak sabitlendi.
- Kapsülün yarı saydam beyaz arka planı ve daha açık çerçevesi eklendi.
- Koyu kırmızı yanlış cevap kartındaki metinler beyaz yapıldı.
- Servis çalışanı önbellek anahtarı `namaz-vakti-gen-v10-3-5-r1-shell` olarak değiştirildi; bu, düzeltilmiş uygulama kabuğunun yeni kurulum önbelleğine alınmasını sağlar.
