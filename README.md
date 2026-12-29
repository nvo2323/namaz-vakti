# Namaz Vakti GEN v10.3.0

## Dosyalar
GitHub Pages için bu klasörün içindeki tüm dosyaları deponun kök dizinine yükle. `index.html`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png` ve `rehber-3d.png` birlikte bulunmalıdır.

## Yayınlama
1. Mevcut depo dosyalarını önce yedekle.
2. Bu paketteki dosyaları GitHub deposunun kök dizinine yükle ve eskilerinin üzerine yaz.
3. GitHub Pages dağıtımının tamamlanmasını bekle.
4. Siteyi çevrimiçi aç. İlk yeni sürüm kontrolünde servis çalışanı güncellemeyi indirip uygulamayı otomatik yeniler.

## Zorunlu güncelleme davranışı
Yeni `sw.js` önce uygulama dosyalarının tamamını önbelleğe alır. Yeni servis çalışanı kurulduğunda etkinleşir; açık uygulama tam ekran güncelleme ekranı gösterir ve yeni sürüm kontrolörü devreye girince kendini yeniler. Bu akış çevrim içi kontrol gerektirir.

## Güvenlik
Supabase `service_role` veya başka gizli yönetici anahtarlarını bu statik siteye ekleme. Sadece tarayıcıda kullanılmak üzere tasarlanan public/anon key ve uygun RLS politikaları kullanılmalıdır.
