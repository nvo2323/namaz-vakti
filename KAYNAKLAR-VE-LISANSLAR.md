# Namaz Vakti GEN v10.3.5 — Kaynaklar ve Lisanslar

## Namaz öğrenme içeriği
Namazın hazırlanma şartları ve iki, üç, dört rekâtlı namazların temel sıralaması; Diyanet İşleri Başkanlığı, *Namaz İlmihali*, özellikle “Namazların Kılınışı” bölümü esas alınarak özgün ve özet cümlelerle hazırlanmıştır.

- Diyanet İşleri Başkanlığı, Namaz İlmihali (PDF): https://dijital.diyanet.gov.tr/File/Download?id=394&path=namaz_ilmihali.pdf
- Diyanet Kur'an Platformu: https://kuran.diyanet.gov.tr/

Uygulamadaki metinler ilmihalin birebir kopyası değildir. Rehber, Türkiye'de yaygın Hanefî uygulamayı başlangıç düzeyinde özetler; farklı mezheplerde bazı ayrıntılar değişebilir. Resmî bir fetva veya kişisel dinî danışmanlık değildir.

## Güzel Ahlak Yolculuğu
Kur'an atıfları sure ve ayet numaralarıyla gösterilmiştir. Hadis atıfları kaynak adı ve bölüm bilgisiyle verilmiştir; açıklamalar özgün özetlerdir.

## Uygulama varlıkları ve üçüncü taraf kaynaklar
- `icon.svg`, `icon-192.png`, `icon-512.png`: Projenin mevcut logosu ve uygulama ikonları; bu sürümde değiştirilmemiştir.
- `rehber-3d.png`: Bu sürüm için üretilmiş özgün, kurgusal eğitim rehberi illüstrasyonu.
- İl/ilçe koordinat verisi: Open Admin Data, CC BY 4.0.
- Harita verisi: OpenStreetMap contributors, ODbL 1.0.
- Supabase istemci kütüphanesi jsDelivr üzerinden sabitlenmiş `@supabase/supabase-js@2.121.0` sürümüyle yüklenir. Bu sürüm 30 Aralık 2026 tarihinde npm kayıtlarında yayımlanmış en yeni v2 sürümü olarak kontrol edilmiştir; paket MIT lisanslıdır. Kütüphane sürümünü sabitlemek, `@2` gibi kayan bir sürüm başvurusu nedeniyle içeriğin sessizce değişmesini önler.

Diyanet İşleri Başkanlığı'nın resmî uygulaması değildir. Üçüncü taraf kaynaklar üzerindeki haklar ilgili sahiplerine aittir.


## Sürüm 10.3.1 görselleri
Bu sürümde `rehber-3d.png`, `namaz-3d-*.jpg` ve `tema-*.jpg` dosyaları Namaz Vakti GEN için özgün yapay zekâ destekli illüstrasyon/arayüz önizleme üretimleri ve bunlardan türetilmiş kırpımlardır. Gerçek kişi veya dinî şahsiyet tasviri olarak sunulmaz; namaz hareketleri eğitim amaçlı temsili görsellerdir.


## Sürüm 10.3.5 arayüz ve güvenlik değişiklikleri
- Ana arayüzün varsayılan renk ailesi mavi/lacivert/beyaz olarak düzenlenmiştir.
- Beş ana sayfa hızlı erişim kartı ve Hicri takvim özeti eklenmiştir.
- Dil listesi 60 seçeneğe çıkarılmıştır; tam metin çevirileri bu sürümde yalnızca Türkçe ve İngilizce olarak etkindir.
- Metin çeviri MutationObserver işleyicisi tüm sayfayı tekrar taramak yerine yalnızca değişen düğümleri işler.
- Service worker yalnızca tanımlı uygulama dosyalarını önbelleğe alır ve bildirim tıklama hedeflerini uygulama kapsamıyla sınırlar.
