# 10.3.6 — Güncelleme Onay Mekanizması Teknik Raporu

## Amaç
Mevcut kullanıcıların yeni HTML/JS özelliklerine yalnızca açıkça "Güncellemeyi yükle" düğmesine bastıktan sonra geçmesini sağlamak.

## Düzenleme
- Root `index.html` 10.3.5 köprü sayfası olarak korunur.
- Yeni gerçek uygulama `releases/10.3.6/index.html` konumuna yerleştirilir.
- `version.json` 10.3.6 ve `mandatory:false` olarak ayarlanır.
- Yeni servis çalışanı `releases/10.3.6/index.html` dosyasını zorunlu kurulum varlığı olarak önbelleğe alır.
- `install` içinde `skipWaiting()` yoktur.
- `SKIP_WAITING` mesajı yalnızca görünür güncelleme butonunun tıklama akışından gönderilir.
- Yeni servis çalışanı aktif olana kadar önceki çalışan ve önbellek korunur.
- Aktif yeni servis çalışanı tüm gezinme isteklerini kendi sürümlü HTML dosyasından karşılar; root `index.html` gelecekteki güncellemelerin içeriğini otomatik sunmaz.
- Bir servis çalışanı olmayan ilk ziyaretçide ilk kurulumdan sonra tek seferlik yenileme yapılır.

## Statik doğrulamalar
- `sw.js` Node sözdizimi kontrolü: başarılı.
- Root ve sürümlü HTML'de gömülü JavaScript bloklarının sözdizimi kontrolü: başarılı.
- JSON manifestleri: başarılı.
- ZIP CRC bütünlük testi: başarılı.
- Node tabanlı servis çalışanı simülasyonu: kurulumda otomatik aktivasyon olmadı; eski cache onaydan önce korundu; yalnızca `SKIP_WAITING` mesajından sonra yeni sayfa etkinleşti.
- `sw.js` içinde install sırasında otomatik `skipWaiting()` çağrısı: yok.
- Root `index.html` sürümü: 10.3.5.
- Sürümlü yeni HTML ve `version.json`: 10.3.6.

## Sınırlar
Gerçek Chromium uçtan uca testi denendi ancak yerel HTTP test sunucusuna erişim ortam politikası tarafından `ERR_BLOCKED_BY_ADMINISTRATOR` ile engellendi. Bu nedenle iki ayrı gerçek tarayıcı profili testi yayın sonrasında da yapılmalıdır. Yayın sonrası iki ayrı tarayıcı profiliyle (biri Güncelle'ye basan, biri basmayan) doğrulanmalıdır. Bu mekanizma web/PWA içeriğini sürüm bazında ayırır; sunucudaki dosyaların herkese erişilebilir olmasını engellemez.
