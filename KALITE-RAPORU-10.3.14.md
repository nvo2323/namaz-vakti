# Namaz Vakti GEN v10.3.14 — kalite raporu

## Uygulanan değişiklikler
- Takva Ligi sıralama RPC'si aylık verilerle ilk 100 katılımcıyı döndürecek biçimde güncellendi.
- RPC `SECURITY DEFINER`, sabit `search_path` ve yalnızca `anon`/`authenticated` execute izniyle çalışır. Doğrudan tablo SELECT politikaları açılmaz. Katılım tetikleyicisi aynı anda gelen başvurularda da 100 aktif kişi sınırını uygular.
- Ana sayfaya tarih bazlı Günün Hadisi ve Günün Kıssası eklendi. İçerikler Türkiye tarihine göre deterministiktir, aynı gün değişmez.
- Kur'an kıssaları sure/ayet referanslarıyla gösterilir. Hadis kartları koleksiyon, hadis numarası ve uygun derece etiketi içerir; açıklamalar özgün özetlerdir.
- Ramazan Bayramı ve Kurban Bayramı günleri/arifeleri Hicrî tarih üzerinden takvimde vurgulanır.
- 1 Ocak tarihlerinde yalnızca özel mesaj overlay'i görünür; 2 Ocak'ta kaldırılır.
- APP_VERSION, version.json, manifest ve Service Worker sürüm/önbellek adı 10.3.14'e yükseltildi.

## Sınırlamalar ve yayımlama adımı
- Takva Ligi anon sıralama izninin etkinleşmesi için ZIP içindeki `supabase/Takva-Ligi-Herkese-Acik-Aylik-Siralama.sql` Supabase SQL Editor'de bir kez çalıştırılmalıdır. Bu işlem uygulama kodundan veritabanına otomatik uygulanamaz.
- Bayram tarihleri uygulamanın `islamic-umalqura` Hicrî takvim hesaplamasına dayanır; yerel hilâl ilanıyla bir günlük fark oluşabilir.
- Beş Risale TXT dosyası hâlen yer tutucudur. Telif/yayın izni doğrulanmadan tam eser metinleri eklenmemiştir.

## Korunan mevcut parçalar
- Prayer records, nafl records ve profiles tablolarına doğrudan genel SELECT izni verilmedi.
- Supabase URL/public key, AI Worker endpoint ve Cloudflare Worker kodu değiştirilmedi.
- Mevcut namaz vakti hesaplama, geri sayım, sıradaki vakit etiketi, kıble, dil/tema, PWA ve diğer sayfalar korundu.
