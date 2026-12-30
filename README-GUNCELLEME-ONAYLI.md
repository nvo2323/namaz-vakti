# Namaz Vakti GEN 10.3.6 — onaylı güncelleme paketi

## Bu paketteki kritik fark

Bu paket **sürüm geçişini kullanıcı onayına bağlar**. Root `index.html`, 10.3.5 uygulamasının güncelleme denetimi yapan köprü sayfası olarak kalır. Gerçek 10.3.6 uygulaması `releases/10.3.6/index.html` içindedir.

- Kullanıcı Güncelle düğmesine basmazsa mevcut servis çalışanı ve eski uygulama sürümü aktif kalır.
- Yeni servis çalışanı kurulup `waiting` durumunda bekler; kurulum sırasında `skipWaiting()` çağrılmaz.
- Yalnızca Güncellemeyi yükle düğmesinden gönderilen `SKIP_WAITING` mesajı yeni sürümü etkinleştirir.
- Aktivasyon sonrası gezinme istekleri yeni sürümün önbelleğe alınmış `releases/10.3.6/index.html` sayfasını döndürür.
- Önceki sürümün cache'i aktivasyon gerçekleşene kadar silinmez.
- Hiç eski sürümü olmayan yeni ziyaretçi ilk kurulumda güncel sürüme geçer.

## GitHub'a yükleme

1. ZIP'i bilgisayarında bir klasöre ayıkla.
2. İçindeki dosya ve klasörleri GitHub deposunun `main` dalındaki kök dizine yükle.
3. `releases/10.3.6/` klasör yapısını aynen koru. İçinde `index.html` ve `manifest.webmanifest` bulunmalı.
4. `index.html` kök dosyası 10.3.5 köprü sayfasıdır. **Silme veya `releases/10.3.6/index.html` ile karıştırma.**
5. Commit yap.

Bu paket tam kaynak ağacıdır; mevcut ikon ve görsel varlıklar da içerir. `index.html` adında iki ayrı dosya vardır: biri kökte (10.3.5 güncelleme köprüsü), diğeri `releases/10.3.6/` içinde (yeni uygulama). İkisini yanlış yere koyma.

## Test

- Eski sürümdeki bir cihazda siteyi aç: uygulama eski arayüzde kalmalı ve güncelleme kartını göstermeli.
- Karttaki durum indirmenin bittiğini söylediğinde bile kullanıcı butona basmadan yeni özellikler açılmamalı.
- Güncellemeyi yükle'ye bas: uygulama bir kez yenilenmeli ve sürüm 10.3.6 olmalı.
- Güncelleme yapılmayan başka bir tarayıcı profili eski sürümde kalmalı.

## Sınırlar

Statik dosya barındırmada servis çalışanı ilk kez kuruluyorsa önceki sürüm olmadığı için ilk kurulum güncel sürümü etkinleştirir. Mevcut uygulama kurulumlarında ise eski sürüm kullanıcı onayına kadar korunur. Gerçek çoklu tarayıcı testi GitHub'a yükleme sonrasında yapılmalıdır.
