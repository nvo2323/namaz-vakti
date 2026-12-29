# Namaz Vakti GEN v10.3.3

## GitHub Pages'e yükleme
ZIP'i bilgisayarında ayıkla. ZIP dosyasını değil, içindeki klasörün **tüm 19 dosyasını** GitHub deposunun ana dizinine yükle. Dosyaları alt klasör içinde bırakma.

`index.html`, `sw.js` ve `version.json` mutlaka aynı yükleme/commit içinde güncellenmelidir. Görsel dosyalar da aynı dizinde bulunmalıdır.

## Güncelleme davranışı
Eski servis çalışanı sayfayı ağdan alıp yeni `index.html` dosyasını göstermiş olsa bile uygulama kurulu sürüm/önbellek bilgisini de kontrol eder. Yeni sürüm varsa ana sayfa gösterilmeden tam ekran güncelleme ekranı görünür. Yeni servis çalışanı yeni dosyaları indirip beklemede hazır olabilir; mevcut uygulamanın değiştirilmesi ve sayfanın yenilenmesi yalnızca kullanıcının **Güncellemeyi yükle** düğmesine basmasıyla gerçekleşir.

Yeni kurulumda gereksiz güncelleme ekranı gösterilmez. Başarıyla güncellenmiş kullanıcıların kurulu sürüm bilgisi saklanır; aynı sürüm için tekrar güncelleme ekranı çıkmaz.

## Korunan özellikler
10.3.2'deki mevcut sayfalar ve işlevler korunmuştur: namaz vakitleri, hesaplar ve Supabase bağlantısı, ibadet takibi, Takva Ligi, güzel ahlak alanı, namazı öğrenme rehberi, dört 3B namaz duruş görseli, dört görselli tema ve diğer mevcut içerikler.

## Dil desteği notu
30 ek dil seçeneği bulunur. Türkçe ve İngilizce arayüz metinleri çevrilidir; diğer dil tercihleri kaydedilir ve desteklenen tarih biçimleri yerelleştirilir. Bu, diğer 30 dilin tüm arayüz metinlerinin çevrildiği anlamına gelmez.

## Güvenlik
Bu statik uygulamaya Supabase `service_role` veya başka gizli yönetici anahtarları ekleme. Tarayıcıda kullanılmak üzere tasarlanmış public/anon anahtar ve uygun RLS politikaları kullanılmalıdır.
