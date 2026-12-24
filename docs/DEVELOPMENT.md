# DraBornDubai geliştirici rehberi

## Web ve Android

Node.js 24 ile proje kökünde çalıştır.

```sh
npm ci --ignore-scripts
npm test
npm run build
python3 -m http.server 8080 --directory web
```

Yerel tarayıcıda [önizlemeyi aç](http://localhost:8080/). `web/app.js` otomatik üretilir. Kaynak bileşenler `src/` içindedir. Stil dosyası `web/app.css` ve sayfa kabuğu `web/index.html` doğrudan kullanılır. Sürümde ana web deposunun sadece `DraBornDubai/` klasörü, `web/` çıktısıyla eşleştirilir.

## Termux ve Expo Go 59

Önizleme yayımdaki arayüzü kullanır. Expo Go ile asıl APK farklı Android çalışma ortamlarıdır. Yerel web geliştirmede aynı cihazdaki tarayıcıyı kullan.

```sh
pkg install git nodejs-lts
git clone https://github.com/DrabornEagle/DraBornDubai.git
cd DraBornDubai/expo
npm ci
npx expo start --localhost
```

Expo Go içinde Metro’nun verdiği adresi aç. Varsayılan adres `exp://127.0.0.1:8081`. Android üzerindeki Termux ortamları Metro’nun tüm yerel bağımlılıklarını desteklemeyebilir. APK kurulumunda Metro gerekmez.

## Yönetim

DraBorn Park / Garage ile ortak oturum altyapısı kullanılır. Var olan e-posta hesabıyla giriş yap ve bu uygulamaya ait özel profili tamamla. Yönetici yetkisi sunucudaki `dbd_admins` kaydından gelir. İstemci kayıt formu yönetici yetkisi sağlamaz.

- **Profilim → Yönetim paneli** ekranında, toplulukla paylaşma iznin olan güncel WhatsApp davetini kaydet. Alanı boş kaydederek kaldırabilirsin.
- **Mesajlar** alanında destek isteklerine yanıt ver. Kişisel bilgileri yalnızca gerektiğinde incele. Üyenin telefon numarası ve WhatsApp üyeliği beyan niteliğindedir.
- Üye inceleme etiketi bir yönetici kararıdır. Kısıtlama yeni ilan ve sohbetleri engeller. Şikâyet edilen mevcut ilanı gizlemek ayrı bir işlemdir.

## Veri modeli ve sınırlar

Canlı projede şema uygulanmıştır. Yeni ve boş bir Supabase projesi için [temel şemayı](../backend/schema.sql), [topluluk tablolarını](../backend/community.sql) ve [ek kontrolleri](../backend/guards.sql) bu sırayla yükle. Sunucuda doğrulanmış bir kullanıcı kimliğini yönetici listesine kaydet. Yeni proje URL’si ve yayınlanabilir anahtar için [yapılandırmayı](../src/config.js) ve web CSP alanlarını birlikte güncelle. Özel anahtar veya servis rolü anahtarını istemciye koyma.

Yetki denemeleri [geri alınan bir işlem](../backend/rls-test.sql) içinde çalışır. Testte uygulama profili olmayan üç örnek hesap gerekir. Akışın şehir sorguları 500’lük sayfalar kullanır. Mesaj listesi en son 500 kaydı getirir. İçeride önceki mesajlar ayrıca yüklenir. Realtime bağlantısına ek olarak sayfa görünür olduğunda ve belirli aralıklarla eşitleme yapılır. Arka planda anlık bildirim yoktur.

Konum verisini güncellemek için [GeoNames](https://download.geonames.org/export/dump/) ülke listesini ve şehir verisini kullan. Listeye bazı yerler elle eklenmiş, mahalleler ve küçük yerleşimler kısmen elenmiştir.

```sh
node scripts/cities.mjs countryInfo.txt cities15000.txt
npm run build
```

## İmzalama ve geri dönüş

[Android iş akışı](../.github/workflows/android.yml) testleri ve web derlemesini çalıştırır, ardından Android API 36 ile paketler. İmza sırları tanımlı değilse yalnızca imzasız çıktı üretir. Bu çıktı doğrudan kurulamaz. İlk sürümün GitHub Actions çıktısı ayrı, özel bir ortamda imzalanmıştır. Aynı sertifikayı tüm güncellemelerde koru.

Otomatik imzalamayı etkinleştirmek için depo sırları `DBD_KEYSTORE_BASE64` ve `DBD_STORE_PASS` kullanılır. Manuel imzalama için `DBD_KEYSTORE` dosya yolu ile `DBD_STORE_PASS` ortam değişkenlerini özel ortamda sağla. Hiçbir anahtar veya parola Git deposuna eklenmez.

```sh
bash scripts/android.sh
bash scripts/sign.sh
```

İmzalı dosya ve güncel SHA-256 listesi `releases/` altında birlikte sürümlenir. [Yayın iş akışı](../.github/workflows/release.yml) paket adı, sürüm, sertifika ve sağlama toplamını kontrol eder.

Geri dönüşte son sağlam sürüm etiketinden web dosyalarını geri yükle. Android için aynı kaynağı daha yüksek bir versionCode ile yeniden imzala. Veritabanı geri dönüşünde canlı kullanıcı verilerini koru, tablo silme işlemlerini otomatikleştirme.
