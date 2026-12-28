# Namaz Vakti Okul — Kaynaklar ve Lisanslar

**Sürüm:** 10.0  
**Yayın adresi:** https://nvo2323.github.io/namaz-vakti/

Bu dosya, uygulamada kullanılan bilinen dış kaynakları ve kullanıcıya tanınan ücretsiz kullanım kapsamını açıklar. Hukuki danışmanlık veya sıfır telif riski garantisi değildir.

## Ücretsiz erişim ve yükleme

Herkes uygulamanın herkese açık web adresini ziyaret edebilir, bağlantıyı paylaşabilir ve destekleyen tarayıcılarda PWA olarak telefonuna veya bilgisayarına ücretsiz yükleyebilir. Uygulamanın kişisel kullanımı için Supabase hesabı zorunlu değildir. Bu kullanım izni, proje sahibinin kontrol ettiği özgün kaynak kodu, tasarım ve içerikleri başka bir üründe yeniden yayımlama, değiştirilmiş sürümünü dağıtma veya satma lisansı vermez. GitHub deposunun herkese açık olması ayrıca açık kaynak lisansı verildiği anlamına gelmez.

## Birinci taraf içerikler

Uygulamaya özgü HTML/CSS/JavaScript kodu, sayfa düzeni, tasarım, yerel SVG/PNG simgeler ve proje için yazılmış özgün açıklamalar; yalnızca hakları proje sahibi tarafından kontrol edildiği ölçüde proje sahibinin hakları kapsamındadır. Başka kişilerden alınmış materyaller bu iddianın dışındadır.

## Üçüncü taraf kaynakları

### Open Admin Data — Türkiye idari birim verisi

- Veri kümesi: Turkey Administrative Divisions.
- Kaynak: https://github.com/open-admin-data/turkey-administrative-divisions
- Yayıncının veri için belirttiği lisans: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Kullanım: il/ilçe isimleri ve yaklaşık merkez koordinatları; uygulamanın seçici ve hesaplama alanlarına uyarlanır.
- Atıf: Open Admin Data, “Turkey Administrative Divisions” dataset, CC BY 4.0. Open Admin Data uygulamayı desteklediği veya onayladığı anlamına gelmez.
- Kaynak sayfasında OCHA COD-AB (HDX) ve isubas/iller_ve_ilceler üst kaynakları da listelenir. Üst kaynakların dosya/alan bazındaki lisans eşlemesi yayımlanmış veri kümesinin genel CC BY 4.0 beyanından ayrı bir doğrulama konusudur. Bu uygulama üst kaynakların ayrı materyallerini bağımsız olarak kopyalamayı amaçlamaz.

### OpenStreetMap

- Kaynak: https://www.openstreetmap.org/ ve https://www.openstreetmap.org/copyright
- Harita verisi lisansı: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Uygulamadaki cami/harita özelliği, yaklaşık konumla OpenStreetMap bağlantısı oluşturur. OSM verisi, Open Admin Data koordinat lisansından ayrı bir lisans katmanıdır.
- Atıf: © OpenStreetMap contributors.

### Supabase JavaScript istemcisi

- Paket: `@supabase/supabase-js@2`, jsDelivr CDN üzerinden yüklenir.
- Lisans: [MIT](https://github.com/supabase/supabase-js/blob/master/LICENSE).
- Bu lisans yalnızca Supabase istemci kütüphanesine uygulanır; uygulamanın tamamına uygulanmaz.
- İstemci kodunda genel Publishable Key kullanılır; service_role/secret anahtarı kullanılmaz.

### Dinî ve eğitim içerikleri

- Ayetler sure/ayet numarasıyla anılır; Türkçe metinler kısa anlam özeti olarak sunulur.
- Hadisler kaynak eser ve bölüm bilgileriyle belirtilir; Türkçe ifadeler uygulama için hazırlanmış anlam özetleridir. Farklı hadis baskılarında bölüm/numara eşlemesi değişebileceğinden yayımdan önce güvenilir bir kaynakla kontrol edilmelidir.
- Dua metinleri ve genel dinî bilgiler, belirli bir yayınevinin mealinden uzun alıntı yapıldığı iddiasıyla sunulmaz. Herhangi bir yayımlanmış çeviri veya açıklama eklendiğinde ayrıca izin ve atıf kontrolü gerekir.
- 5–8. sınıf Din Kültürü soruları çalışma amacıyla proje için hazırlanır. Genel ders kazanımları ve olgular başka yayınların özgün soru metinleriyle karıştırılmamalıdır. Kaynaktan birebir alınmış veya uyarlanmış bir soru varsa kaynağı ve lisans/izin bilgisi ayrıca kaydedilmelidir. Sınav bölümü resmî MEB sınavı veya soru bankası değildir.

## Namaz vakti hesabı ve Diyanet açıklaması

Namaz vakitleri uygulama içinde, seçilen yerin yaklaşık koordinatları ve astronomik hesaplamalarla cihazda oluşturulur; harici namaz vakti API'si kullanılmaz. Hesaplanan sonuçlar yaklaşık bilgilendirme amaçlıdır ve resmî Diyanet vakitleriyle birebir aynı olacağı garanti edilmez. Resmî takvim: https://namazvakitleri.diyanet.gov.tr/tr-TR. Uygulama Diyanet İşleri Başkanlığı'nın resmî uygulaması değildir ve kurum tarafından onaylandığı anlamına gelmez.

## Kütüphane ve dosyalar

Bu sürümde ayrı bir harici fotoğraf, müzik, video veya font dosyası yüklenmez. Yerel simgeler `icon.svg`, `icon-192.png` ve `icon-512.png` dosyalarıdır. Harici bir görsel, font, ses veya başka bir paket eklendiğinde kaynak, sürüm ve lisans bilgisi bu kayda eklenmelidir.

## Hak ve kullanım sınırı

Ücretsiz web/PWA kullanımı serbesttir. Proje sahibinin haklarını kontrol ettiği özgün kod, arayüz, simge ve metinlerin yeniden yayımlanması, başka projeye alınması, değiştirilerek dağıtılması veya satılması için ayrıca izin gerekir. Üçüncü taraf açık lisanslarının kendi izin ve yükümlülükleri aynen geçerlidir.
