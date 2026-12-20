# Canlıya Geçiş Hazırlık Kontrol Listesi

**Durum fotoğrafı:** 19 Aralık 2026  
**Amaç:** Mock verilerle geliştirilen uygulamayı gerçek hastalara açmadan önce entegrasyon, hukuk, güvenlik, operasyon ve mağaza yayını işlerini izlemek. Bu liste teknik/iş sahipleri tarafından tamamlandıkça kanıt veya bağlantı eklenerek güncellenmelidir.

> **Mevcut karar:** Uygulama canlıya hazır değildir. Aşağıdaki zorunlu maddeler tamamlanıp staging ortamında doğrulanmadan gerçek hasta verisi veya gerçek randevularla kullanıma açılmamalıdır.

## Mevcut durum: mock ve yer tutucular

| Alan | Kod tabanındaki durum | Canlı öncesi anlamı |
|---|---|---|
| HBYS / randevu | `HBYS_DRIVER=mock` varsayılan. `BizmedHbysClient` gerçek uç noktalar yerine “uygulanmadı” hatası döndürüyor. | BizMed teknik bilgileri alınmalı, adapter tamamlanmalı ve gerçek/sandbox akışları test edilmeli. |
| SMS / OTP | Yalnızca mock SMS sağlayıcısı tanımlı; üretimde mock seçimi başlangıçta reddediliyor. | Sağlayıcı, gönderici başlığı, şablon, limit ve teslimat davranışları belirlenip entegrasyon yapılmalı. |
| Ödeme | Mock sağlayıcı çalışıyor; `iyzico`/`paytr` seçenekleri yer tutucu ve gerçek ödeme işlemi yapmıyor. `PATIENT_SELF_REFUND_ENABLED=false` varsayılan; mock dışı sağlayıcılarda 3DS dönüşü `provider.verify` sonucuna bağlandı. | Sağlayıcı seçimi, 3D Secure, ham gövde (`rawBody`) + replay korumalı webhook, iade politikası ve BizMed tahsilat bildirimi tamamlanmalı. |
| WhatsApp | Mock istemci var; Cloud API seçeneği gerçek gönderim yapmayan yer tutucu. | Sağlayıcı/numara/şablonlar netleşmeli ve izin/teslimat akışları test edilmeli. |
| Push | Mobil cihaz token'ı kaydedilebiliyor; API tarafında gerçek push gönderimi henüz yapılmıyor. | Gönderim sağlayıcısı, teslimat, geçersiz token temizliği ve deep link akışı tamamlanmalı. |
| Yapay zekâ modülleri (5 modül) | Randevu asistanı, dijital triyaj, sonuç açıklama, kalori tahmini ve kişiselleştirilmiş öneri modülleri `MockAiProvider` ile çalışıyor; gerçek model çağrısı yapılmıyor. | Canlıda kullanılacaksa AI sağlayıcısı, KVKK koşulları, BizMed `submitDoctorNote` ucu, mobil kamera/galeri izni ve klinik güvenlik onayı alınmalı; aksi halde canlıda kapalı tutulmalı. |
| Sonuçlar / reçeteler | BizMed istemcisinde LIS/PACS sonuç belgesi, `getPacsViewerUrl` (mock imzalı bağlantı) ve e-Reçete metotları yer tutucu. | Gerçek veri kaynakları, imzalı PACS viewer bağlantısı, yetkilendirme ve yayın kuralları doğrulanmalı. |
| Faz A ürün akışları | Şikâyet->bölüm/hekim yönlendirme (`complaint-router.ts`), AI önerisinden doğrudan sepete/ödemeye geçiş, ilgi alanına göre içerik akışı sıralaması (`personalized`) ve platform görsel seçici adaptörü (`mealImagePicker.ts`) hazır. | Canlı katalog/fiyat eşleşmeleri, gerçek LLM/Vision modeli ve native `expo-image-picker` izinleri doğrulanmalı. |
| Faz B altyapıları | e-Muayene (`TELEHEALTH_DRIVER=mock`, üretimde mock engelli), UTM/attribution + CMS adaptörleri (`apps/api/src/marketing`) ve temel Web Yönetim/Kurum Portalı (`apps/admin`) hazır. Detaylar: [roadmap-gaps.md](./roadmap-gaps.md). | Canlı WebRTC/MoH onayı, Meta CAPI/Google Ads/CMS kimlikleri ve `apps/admin` HTTPS/SSO barındırması tamamlanmalı. |
| Veritabanı | `infra/docker-compose.yml` yerel PostgreSQL geliştirme ortamı sağlıyor. | Canlı veritabanı, ağ erişimi, yedekleme ve geri yükleme süreci ayrıca kurulmalı. |
| Örnek içerik | Seed; örnek hekim, kampanya, kurum ve içerik verileri ekliyor, üretim ortamında çalışmayı reddediyor. | Örnek kayıtlar canlıya taşınmamalı; şube, hekim, fiyat ve içerikler yetkili kaynakla doğrulanmalı. |
| KVKK metinleri | Rıza belgeleri `draft-0` ve hukuk onayı bekleyen yer tutucu metin içeriyor. | Hukuk onaylı metinler ve geçerli sürümler eklenmeden canlıya açılmamalı. |
| Mobil API adresi | `app.config.ts` ve `resolveApiBaseUrl` üretim derlemesinde `https://` URL'yi zorunlu tutuyor; localhost/HTTP reddediliyor. | `eas.json` içindeki `EXPO_PUBLIC_API_URL` canlı HTTPS alan adıyla doldurulmalı ve derleme sırasında doğrulanmalı. |
| Hata izleme (Sentry) | API (`sentry-scrubber.ts`) ve mobil (`src/lib/sentry.ts`) sıfır-PII zarf göndericisi hazır; DSN tanımsızken kapalı. | Sentry projesi, veri saklama bölgesi, DPA ve canlı DSN değerleri tanımlanmalı. |
| Hesap silme ve mağaza gizliliği | `DELETE /v1/auth/account`, anında token iptali, hasta PII temizliği ve mobil `Hesabımı Sil` ekranı hazır. | Hukuk onaylı gizlilik politikası URL'i ve Google Play harici silme web bağlantısı onaylanmalı. |
| Sunucu güvenliği ve bağımlılıklar | `HealthConsentGuard`, `UserThrottlerGuard`, `helmet`, `2 MB` JSON sınırı, sağlık okumalarında `strict: true` audit ve çalışma zamanı `zod` `4.6.7` etkin. | Canlı proxy katmanına göre `TRUST_PROXY_HOPS` ayarlanmalı; ham gövde webhook doğrulaması ve derleme/CLI `npm audit` uyarıları (`prisma`, `effect`, `deepmerge-ts`, `expo`/`minimatch`) değerlendirilmeli. |

Üretim ortamı değişkenleri için ayrıca [API ortam örneğini](../apps/api/.env.example) ve mevcut entegrasyon kararları için [entegrasyon sorularını](./integration-questions.md) kullanın. Mock/yer tutucu detayları değiştikçe bu tabloyu kodla birlikte güncelleyin.

## P0 — Canlıya çıkış engelleri

### İş kapsamı ve entegrasyonlar

- [ ] Canlı ilk sürümde açılacak özellikleri onaylayın; canlı servisi hazır olmayan özellikleri kapalı tutun.
- [ ] [Entegrasyon soruları](./integration-questions.md) için her soruya karar/sorumlu/hedef tarih ekleyin; cevapsız zorunlu kararları engel olarak takip edin.
- [ ] BizMed'den onaylı API sözleşmesi, test ortamı, erişim yöntemi, şube kodları ve servis hesabı alın; `BizmedHbysClient` içindeki gerekli metotları tahmin yürütmeden tamamlayın.
- [ ] Şube, bölüm, hekim, uygun saat, hasta eşleştirme, randevu oluşturma/iptal, dijital triyaj doktor notu (`submitDoctorNote`) ve idempotency davranışlarını BizMed sandbox'ında uçtan uca doğrulayın.
- [ ] LIS/PACS sonuçları, resmi rapor/PDF erişimi ve reçete/e-Reçete verisini kaynağından alıp hasta yetkisi ve yayın kurallarıyla test edin.
- [ ] SMS sağlayıcısını seçip gerçek OTP gönderimi, teslimat hatası, yeniden deneme, hız limitleri ve kötüye kullanım senaryolarını doğrulayın.
- [ ] Ödeme sağlayıcısını seçip hosted 3D Secure, ham gövde (`rawBody`) + zaman damgası + `eventId` tekrar (replay) korumalı imza doğrulamalı webhook, idempotent tahsilat, `PATIENT_SELF_REFUND_ENABLED` iade politikası kararı ve BizMed/e-Arşiv mutabakatını test edin.
- [ ] WhatsApp canlı kanalda kullanılacaksa resmi numara, onaylı şablon, kullanıcı izni, webhook ve başarısız teslimat yönetimini tamamlayın.
- [ ] Push kullanılacaksa seçilen Expo/FCM/APNs gönderim yolunu, token yaşam döngüsünü, kullanıcı tercihlerini ve bildirimden doğru ekrana açılmayı doğrulayın.
- [ ] İçerik görselleri ve şube fotoğrafları için yetkili kaynak, kullanım hakkı, barındırma/CDN, erişim ve boyut sınırlarını belirleyin.
- [ ] Seed/fixture verileri yerine doğrulanmış şube, bölüm, hekim, çalışma saatleri, hizmet/fiyat, kampanya ve yayınlanabilir içerik verisini yükleyin; canlı veritabanında örnek hekim/kampanya bulunmadığını kontrol edin.

### Canlı ortam ve güvenlik

- [ ] Üretimde desteklenmeyen sürücülerin başlatılmasını fail-closed biçimde engelleyin. Mevcut ortam doğrulaması SMS/ödeme/WhatsApp mock seçimlerini reddediyor; HBYS ve AI mock seçimleri için de canlı kullanım kararı ve koruması açıkça tanımlanmalı.
- [ ] Canlı API ve veritabanını ayrı, erişimi kısıtlı ortamlarda kurun; staging/prod verilerini ve kimlik bilgilerini birbirinden ayırın.
- [ ] HTTPS alan adı, TLS yenilemesi, güvenlik duvarı/erişim kuralları ve mobil uygulamadaki canlı API adresini doğrulayın.
- [ ] JWT, veritabanı ve sağlayıcı sırlarını secret manager'da tutun; webhook imzalarını doğrulayın, anahtar rotasyonu ve iptal prosedürünü belgeleyin.
- [ ] Üretimde rate limit/throttling (`UserThrottlerGuard`: girişli kullanıcıda `userId`, anonimde IP), doğru `TRUST_PROXY_HOPS` ayarı, `helmet` güvenlik başlıkları, `2 MB` JSON gövde sınırı, CORS/origin kısıtlaması ve yönetim uçlarının rol denetimini staging'de doğrulayın.
- [ ] Kalan derleme/CLI `npm audit` bulgularını (`prisma`, `effect`, `deepmerge-ts`, `expo`/`minimatch`) yayın öncesi gözden geçirip bakım penceresi veya kabul kararı kaydedin.
- [ ] Üretim Swagger/API dokümantasyonu erişimini, hata yanıtlarında hassas veri sızıntısını ve sağlık verisi içermeyen log politikasını gözden geçirin.
- [ ] PostgreSQL için otomatik yedek, saklama süresi, şifreleme, erişim yetkileri ve düzenli geri yükleme tatbikatı kurun.
- [ ] Migration'ları staging'de üretime benzer veri hacmiyle prova edin; geri dönüş/rollback ve bozuk deploy'dan toparlanma adımlarını yazın.
- [ ] Audit kayıtlarının kapsamı, değiştirilemezliği, erişimi, saklama süresi ve sağlık verisi okumalarında fail-closed (`strict: true`) davranışının yük altındaki etkisi için KVKK/teknik onay alın.

### KVKK, rıza ve klinik güvenlik

- [ ] Aydınlatma, sağlık verisi açık rızası, pazarlama ve analitik izin metinlerini hukuk onaylı içerik ve sürüm numaralarıyla yayınlayın.
- [ ] Sunucu tarafı `HealthConsentGuard` (`403 consent_required`) kuralının sürüm artışlarında yeniden onay istediğini; rıza geri çekme, hesap silme, veri erişim/düzeltme ve destek başvurusu akışlarını uçtan uca test edin.
- [ ] Veri saklama/silme sürelerini ve hasta, akraba, kampanya, bildirim, ödeme, audit ve AI kayıtlarına erişim yetkilerini belirleyin.
- [ ] SMS, HBYS, ödeme, push, WhatsApp, medya ve varsa AI sağlayıcıları için veri işleme sözleşmesi, alt işleyen, aktarım yeri ve KVKK uygunluğunu onaylatın.
- [ ] 5 AI modülü (randevu asistanı, dijital triyaj, sonuç açıklama, kalori tahmini, kişiselleştirilmiş öneri) canlıda açılacaksa sağlayıcıdan bağımsız klinik güvenlik incelemesi yapın: PII maskeleme, görünmez karakter temizliği, acil belirti algısı, sabit 112 metni/çevirileri, `output-guard` teşhis/doz engeli, yemek görselinde sıfır saklama (zero-retention), yanlış yanıt, sağlayıcı kesintisi ve insan desteğine yönlendirme.
- [ ] Uygulama içindeki sağlık içeriklerinin tıbbi doğruluğunu, sorumlu onay sahibini ve güncelleme tarihini belirleyin; AI'nın teşhis/tedavi vermediğini açıkça gösterin.

## P1 — Yayın ve işletim hazırlığı

### Mobil uygulama mağazaları

- [ ] iOS/Android bundle kimlikleri, imzalama sertifikaları, mağaza hesapları ve ayrı staging/production build profillerini oluşturun.
- [ ] Mağaza adı/açıklaması, ikonlar, ekran görüntüleri, destek ve gizlilik politikası URL'leri, yaş derecelendirmesi ve veri güvenliği beyanlarını tamamlayın.
- [ ] Deep link ve ödeme dönüş adreslerini gerçek alan adlarıyla yapılandırıp iOS ve Android'de doğrulayın.
- [ ] İzin istemlerini (bildirim, biyometri ve kalori modülü açılırsa kamera/galeri `expo-image-picker` izinleri) yalnızca gereken yerde açıklayın; üretim derlemesinde `https://` API adresi zorunluluğunu, uygulama içi hesap/veri silme ve destek yollarını doğrulayın.
- [ ] Yayın sürümünü, otomatik güncelleme/rollback yaklaşımını ve mağaza incelemesi için test hesabı/senaryolarını hazırlayın.

### Test, izleme ve destek

- [ ] Staging'de gerçek sağlayıcı sandbox'ları ve kişisel veri içermeyen test hesaplarıyla kritik akışları çalıştırın: OTP, giriş/çıkış, şube bazlı randevu, tekrar slot doğrulama, randevu, sonuç/PDF, reçete ve ödeme.
- [ ] Yetkisiz hasta/akraba erişimi, iptal, tekrar eden webhook, zaman aşımı, ağ kesintisi, sağlayıcı hatası ve rate limit durumlarını test edin.
- [ ] Erişilebilirlik, çevrimdışı/ağ değişimi, desteklenen diller, farklı cihazlar ve düşük performanslı cihazlarda son kabul testini yapın.
- [ ] API, veritabanı ve entegrasyonlar için sağlık kontrolü, hata oranı/gecikme, kuyruk/gecikmiş işlem ve sağlayıcı kesintisi alarmlarını kurun; sıfır-PII Sentry (`SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN`) bağlantısını doğrulayın.
- [ ] Yayın öncesi [release-checklist.md](./release-checklist.md) adımlarını ve `npm run test:smoke --workspace @optimed/api` duman testini tamamlayın.
- [ ] Log/analitik araçlarında TC kimlik numarası, telefon, sağlık sonucu, token ve sırların tutulmadığını örnek kayıtlarla doğrulayın.
- [ ] Canlı olay sorumluları, hastane/çağrı merkezi eskalasyonu, KVKK ihlal bildirimi, sağlayıcı kesintisi, yedekten dönüş ve geri alma prosedürlerini belirleyin.
- [ ] Destek ekibine kullanıcı doğrulama, randevu uyuşmazlığı, ödeme iadesi, rıza ve hesap silme süreçleri için talimat verin.

## Go / No-Go

- [ ] Tüm P0 maddeleri tamamlandı ve kanıtları staging kabul kaydına eklendi.
- [ ] Canlıda kapalı tutulacak özellikler ve mock sürücülerin production'da engellendiği doğrulandı.
- [ ] Hukuk/KVKK, klinik sorumlu, entegrasyon sahibi, operasyon ve mobil/API yayın sorumlusu onay verdi.
- [ ] Geri alma, yedekten dönüş ve olay iletişim planı prova edildi.

**Canlıya çıkış kararı:** ☐ Go  ☐ No-Go  
**Karar tarihi / sürüm:**  
**Onaylayanlar / kanıt bağlantıları:**  
