<div align="center">
  <img src="docs/cover.jpg" width="100%" alt="DraBornDubai • Şehrini seç. İhtiyacını paylaş. Sohbeti başlat."/>
  <br/><br/>
  <a href="https://github.com/DrabornEagle/DraBornDubai/releases/download/v0.1/DraBornDubai-v0.1.apk"><img height="38" alt="Android APK indir" src="https://img.shields.io/badge/Android_APK_indir-v0.1-463EF2?style=for-the-badge&amp;logo=android&amp;logoColor=white&amp;labelColor=16183B"/></a>
  &nbsp;
  <a href="https://www.draborneagle.com/DraBornDubai/"><img height="38" alt="Web uygulamasını aç" src="https://img.shields.io/badge/Web_uygulamasını_aç-0D8174?style=for-the-badge&amp;logo=googlechrome&amp;logoColor=white"/></a>
  &nbsp;
  <a href="https://github.com/DrabornEagle/DraBornDubai/releases"><img height="38" alt="Sürümler" src="https://img.shields.io/badge/Sürümler-16183B?style=for-the-badge&amp;logo=github"/></a>
  <br/><br/>
  <a href="https://github.com/DrabornEagle/DraBornDubai/actions/workflows/android.yml"><img alt="Android derleme durumu" src="https://github.com/DrabornEagle/DraBornDubai/actions/workflows/android.yml/badge.svg"/></a>
  <a href="https://github.com/DrabornEagle/DraBornDubai/actions/workflows/release.yml"><img alt="İmza ve dağıtım durumu" src="https://github.com/DrabornEagle/DraBornDubai/actions/workflows/release.yml/badge.svg"/></a>
</div>

## Aynı şehirde birbirini bulmak

Dubai Marina’da ev mi arıyorsun? Abu Dhabi’de bir etkinlik mi düzenliyorsun? Şehirlerini birlikte seç. **Arıyorum** ile ihtiyaçları, **Sunuyorum** ile hizmetleri ve diğer teklifleri gör. İlgilendiğin ilandan özel sohbet aç. Telefonunu herkese göstermen gerekmez.

<table>
<tr>
<td width="33%"><img alt="Şehir akışı ve kategoriler" src="docs/discover.png"/></td>
<td width="33%"><img alt="Şehirlere ve ülkeye göre çoklu seçim" src="docs/locations.png"/></td>
<td width="33%"><img alt="İlan ayrıntısı" src="docs/listing.png"/></td>
</tr>
<tr><th>Keşfet</th><th>Şehirlerini seç</th><th>İlanı incele</th></tr>
</table>

## Hızlı başlangıç

1. [İmzalı APK’yı indir](https://github.com/DrabornEagle/DraBornDubai/releases/download/v0.1/DraBornDubai-v0.1.apk) veya [tarayıcıda aç](https://www.draborneagle.com/DraBornDubai/). Android 8 ve üzeri ile güncel Android System WebView kullan.
2. Sağ üstteki şehir seçicisinden ülkeleri ve şehirleri belirle. Başlangıçta Dubai ile Abu Dhabi birlikte seçilidir.
3. Kategoriye dokun veya arama yap. Fiyat, para birimi, fotoğraf ve aciliyet filtrelerini birlikte kullan.
4. İlan vermek veya yazışmak için hesabına giriş yap ve özel profilini tamamla. Aynı hesapla Android ve web arasında geçiş yapabilirsin.

> Akış boşken çıkan **Örnek** kartları kurgusaldır. Profilinden gizleyebilirsin. Gerçek ilanların ayrıntısında **Mesaj gönder** düğmesi bulunur.

## v0.1 ile gelenler

| Alan | Kullanım |
| --- | --- |
| Şehirler | 244 ülke ve bölgedeki 6.589 yer arasından 16’ya kadar seçim |
| Kategoriler | Emlak, araç, iş, hizmet, ulaşım, etkinlik, işletme, eğitim, al sat, döviz, topluluk ve diğer |
| İlanlar | En fazla üç fotoğraf, semt, fiyat, dönem, ek bilgi ve ilk 24 saate özel acil etiketi |
| İlan yönetimi | Düzenleme, kapatma, yeniden açma ve silme |
| Mesajlar | İlan ve ilgili üye başına ayrı konuşma, okunmamış mesaj işareti ve engelleme |
| Topluluk | WhatsApp üyelik beyanı, yönetici tarafından eklenen davet bağlantısı ve özel destek kutusu |
| Yönetim | Üye inceleme, şikâyetler, ilan gizleme, yayın ve sohbet kısıtlaması |

![Geniş ekranda DraBornDubai](docs/desktop.png)

## Güvenli kullanım

- Kayıtta ad, soyad ve uluslararası telefon numarası istenir. Akışta yalnızca görünen ad yayımlanır. Telefon ve grup üyeliği kullanıcı beyanıdır. Otomatik SMS veya kimlik doğrulaması yoktur.
- Şüpheli ilanı **İlanı bildir** ile ilet. Sohbetteki engelleme düğmesi karşılıklı mesaj erişimini kapatır. İlan silinirse bağlı mesajlar da silinir.
- **Profilim → WhatsApp grubu** üzerinden davete ulaş. Henüz bağlantı tanımlanmamışsa yöneticiye istek gönder. WhatsApp grubuna katılınca grup üyeleri telefon numaranı görebilir.
- Döviz kategorisi lisanslı kurum tavsiyeleri içindir. Platform para transferi, döviz takası veya emanet ödeme hizmeti sunmaz. [BAE Merkez Bankası sicili](https://centralbank.ae/en/licensing)

## Geliştirme ve dağıtım

| Katman | Kaynak |
| --- | --- |
| Ortak arayüz | [Preact, Manrope ve Lucide](src/) · [Web çıktısı](web/) |
| Android | [WebView ve sistem belge seçicisi](android/) · `com.draborneagle.draborndubai` · versionCode 1 |
| Expo Go | [SDK 59 önizlemesi](expo/) · yayımlanmış web sürümünü açar |
| Veri | [Supabase, erişim kuralları ve testleri](backend/) |
| Web yayını | [DrabornEagle_Web / DraBornDubai](https://github.com/DrabornEagle/DrabornEagle_Web/tree/main/DraBornDubai) |

[Kurulum ve test](docs/DEVELOPMENT.md) · [Sürüm notları](releases/NOTES.md) · [APK sağlama toplamı](releases/SHA256SUMS) · [Atıflar ve lisanslar](web/NOTICE.txt)

Android APK arayüzü ve görselleri paketten açar. İlanlara erişmek, hesap işlemleri ve sohbet için internet gerekir. iOS sürümü bu dağıtıma dahil değildir.

<div align="center"><a href="https://www.draborneagle.com/"><strong>DrabornEagle</strong></a> · DraBornDubai</div>
