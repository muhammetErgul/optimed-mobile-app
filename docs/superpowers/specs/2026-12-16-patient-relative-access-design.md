# Hasta Yakını ve Veli Erişimi

## Amaç

Hasta, kendi sağlık kayıtlarına erişecek yakınına süre ve kapsamı sınırlı izin verebilsin; kodu kullanan yakının erişimi hasta ayrıca onaylamadan başlamasın. Profil seçicisinden kişi değiştirilebilsin. Ebeveyn, yetki kapsamlarını seçerek henüz hesabı olmayan küçük çocuğu için ayrı bir veli akışı kullanabilsin.

## Mevcut durum

- `PatientRelation` modeli davet kodu hash'i, durum, kapsam, son kullanma, iptal ve `isGuardian` alanlarını zaten içeriyor; çocuk hastaların `Patient.userId` alanı boş kalabiliyor.
- `PatientAccessService` erişilebilir hastaları listeliyor ve sonuç/reçete erişiminde aktif, onaylı, süresi dolmamış kapsamı doğruluyor.
- Profil ve sonuçlar ekranında yakın seçici mevcut. Yakın davet etme, kodu kullanma, bekleyen isteği onaylama/reddetme ve iptal uçları yok.
- Randevu listesi yalnızca kendi hasta kaydını kullanıyor; `appointments` kapsamı bu akışa bağlanmamış.

## Hedefler

- Telefon OTP ile oturum açmış hasta, davet kodu ve kapsam/süre oluştursun; ham kod yalnızca oluşturma yanıtında bir kez gösterilsin, veritabanında yalnızca anahtarlı hash tutulsun.
- Yakın kodu kullandığında ilişki `pending` kalsın. Hasta isteği onaylayınca `active` ve `consentedAt` olsun; reddetme/iptal erişimi engellesin.
- Erişim yalnızca seçilen `appointments`, `results`, `prescriptions` kapsamlarında ve tanımlı süre boyunca mümkün olsun. Hasta istediği an izni iptal edebilsin.
- Hasta profili seçicisi mevcut kendim/yakınım deneyimini kullansın; randevu listesi de seçilen hasta bağlamına göre okunsun.
- 18 yaş altı çocuk için parent/guardian kendi hesabından kapsamları seçilmiş bağımlı hasta profili oluşturabilsin. Geliştirme MVP'sinde ebeveyn beyanı ve geçerli doğum tarihi kontrolü kullanılsın; veli erişimi çocuğun 18. yaş gününün başlangıcında (UTC) otomatik sona ersin.
- İlişki yönetimi ve yakın adına yapılan klinik veri erişimleri `@Audited` ile kaydedilsin; audit metadata'sına ham davet kodu veya sağlık verisi eklenmesin.

## Kapsam dışı

- Üretim ortamında hukuki velayet doğrulaması, e-Devlet/kimlik sağlayıcısı entegrasyonu veya hastane admin paneli.
- Yakın hesabına hasta adına randevu oluşturma, değiştirme veya iptal etme yetkisi. MVP'de `appointments` kapsamı yalnızca liste/detay okumasıdır.
- Yakın aracılığıyla çocuk hesabı açma veya bir hasta kaydını mevcut kullanıcı hesabına bağlama.

## Yaklaşımlar

1. **Mevcut hasta modülünü genişletmek (seçilen):** Var olan `PatientsModule`, `PatientAccessService`, erişim modeli ve profil seçicisini kullan; yalnızca davet/onay API'si, çocuk kaydı ve eksik randevu okuma bağını ekle. Tek yetki doğrulama kaynağını korur.
2. **Ayrı Family/Relations modülü ve ekranı:** İlişki yönetimini ayrı tutar, ancak mevcut hastane/profile API'si ve erişim denetimini böler; bu ölçekte tekrar ve senkronizasyon riski getirir.

## Kararlar ve güvenlik kuralları

- Hasta onayı, davet kodunun kullanılmasından ayrıdır. Kod kullanımı yalnızca bekleyen talebi doğru hasta kaydına bağlar; klinik veri onaydan önce açılmaz.
- Davet kodu 24 saat geçerlidir ve bir kez kullanılabilir. İzin süresi için 30/90/365 günlük seçenekler sunulur; varsayılan 90 gündür. Süresi biten veya iptal edilen ilişki erişim denetiminden geçemez.
- Kod kriptografik olarak rastgele üretilir; ham değer loglanmaz veya saklanmaz. Hash, mevcut uygulama sırlarıyla anahtarlı biçimde saklanır.
- Veli MVP akışı, ebeveynin kendi hesabında açık onayı, seçilen kapsamlar ve çocuğun doğum tarihinin 18 yaş altında olmasını gerektirir; veli ilişkisinin bitişi çocuğun 18. yaş gününün UTC başlangıcıdır. Bu, hukuki velayet kanıtı değildir ve üretime açılmadan önce hukuk/ürün sahibi doğrulama kuralı belirlemelidir.
- Yakın için sonuç/reçete ve randevu okuması `PatientAccessService` kapsam denetiminden geçer. Randevu yazma ve değiştirme işlemleri yalnızca hastanın kendi hesabında kalır.
- Yeni API uçları ve mevcut hasta adına erişilen uçlar audit edilir; istek gövdeleri ve ham davet kodları audit metadata'sına alınmaz.
- Mevcut tablo alanları kapsamı karşılamalıdır; yeni şema/migration ihtiyacı uygulama sırasında doğrulanır ve gerekiyorsa geri alınabilir migration eklenir.

## Kabul ölçütleri

- Geçersiz, süresi dolmuş veya tekrar kullanılmış kod erişim vermez.
- Yakın, hasta onayından önce erişilebilir hasta listesinde veya klinik veride görünmez; onay sonrası yalnızca izin verilen kapsamları görür.
- İptal ve süre bitimi erişimi derhal kaldırır; API doğrudan çağrılarında da kapsam kontrolü uygulanır.
- Veli akışı yalnızca 18 yaş altı doğum tarihiyle oluşturulur ve erişim 18. yaş gününde sona erer.
- Profildeki kişi seçimi sonuç/reçete ve randevu okumalarına uygulanır; randevu yazma işlemleri yakın seçiliyken engellenir.
- Başarılı ve başarısız ilişki/erişim işlemleri audit edilir; ham davet kodu ve klinik veri audit kaydına girmez.
- API ve mobil testleri OTP/onay, scope, süre, iptal ve veli sınırlarını doğrular.

## Üretim öncesi açık kapı

Ebeveyn beyanı yalnızca geliştirme/MVP varsayımıdır. Gerçek hasta verisiyle kullanımdan önce KVKK/hukuk ekibi ve ürün sahibi; veli/vasilik doğrulamasını, rıza metinlerini ve denetim gereksinimlerini onaylamalıdır.
