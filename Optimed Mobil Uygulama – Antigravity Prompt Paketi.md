# Optimed Mobil Uygulama – Antigravity Prompt Paketi

React Native (Expo) • Node.js API • Lokal PostgreSQL • Taslak v1

## 1. Önce bilmeniz gereken

- **Mobil uygulama PostgreSQL'e doğrudan bağlanamaz.** Araya bir API (backend) gerekir: Mobil → API → PostgreSQL. Bu pakette API'yi de kuruyoruz.
- Lokal PostgreSQL için Docker Compose önerilir; telefon/emülatör API'ye ulaşır, veritabanına değil. Android emülatör için adres `10.0.2.2`, gerçek cihaz için bilgisayarınızın yerel IP'si (örn. `192.168.x.x`) kullanılır.
- BizMed, ödeme, SMS, WhatsApp, PACS ve AI bağlantıları şimdilik **mock adaptörlerle** kurulur; gerçek bilgiler `.env` dosyasına sonradan yazılır.
- `SKILL.md` dosyası ayrıca verilmiştir: `.agents/skills/react-native/SKILL.md`. Not: Antigravity sürümüne göre skill klasörü `.agent/skills/` (tekil) olarak da okunabilir. Ajan kuralları görmezse klasör adını bu şekilde de deneyin.

## 2. Mimari

**Katmanlar:** Mobil (Expo/React Native) → REST API (NestJS) → PostgreSQL. API'nin altında adaptör katmanı: `HbysClient`, `PaymentProvider`, `SmsProvider`, `WhatsappClient`, `PacsClient`, `AiProvider`. Her biri önce mock, sonra gerçek uygulama.

**Depo yapısı (monorepo):**

- `apps/mobile`: Expo + React Native + TypeScript
- `apps/api`: NestJS + Prisma + PostgreSQL
- `packages/shared`: Zod şemaları, ortak tipler
- `infra`: docker-compose.yml, örnek .env dosyaları
- `docs`: mimari notlar, entegrasyon soruları
- `.agents/skills/react-native/SKILL.md`: ajan kuralları

**Veri tabanı (başlangıç tabloları):** users, patients, patient\_relations (hasta yakını), hospitals, departments, doctors, appointments, results, prescriptions, campaigns, discount\_rules, organizations, organization\_members, orders, payments, notifications, content\_posts, consents, ai\_sessions, audit\_logs.

**Kimlik doğrulama:** Telefon + SMS OTP (geliştirmede mock sağlayıcı), JWT access/refresh, biyometrik kilit (isteğe bağlı).

## 3. Teknoloji Yığını

| Alan | Seçim | Neden |
| --- | --- | --- |
| Mobil | Expo (dev build) + React Native + TypeScript | Tek kod, hızlı geliştirme, EAS build |
| Yönlendirme | Expo Router | Dosya tabanlı, derin bağlantı desteği |
| Durum/veri | TanStack Query + Zustand | Sunucu ve istemci durumu ayrımı |
| Form/doğrulama | React Hook Form + Zod | Paylaşılan şemalar |
| Dil | i18next | tr (varsayılan), en, bg, ro |
| Güvenli saklama | expo-secure-store | Token saklama |
| Bildirim | expo-notifications + FCM/APNs | Kampanya ve hatırlatma |
| API | NestJS + Prisma | Modüler yapı, migration desteği |
| Veritabanı | PostgreSQL (Docker, lokal) | İstediğiniz yapı |
| Önbellek/kuyruk | Redis (isteğe bağlı) | Bildirim/iş kuyruğu |
| Test | Jest, React Native Testing Library, Supertest | Hem mobil hem API |
| Kalite | ESLint, Prettier, TypeScript strict, Husky | Tutarlılık |

## 4. Renkler ve Tasarım

Optimed web sitesinin içeriğini okuyabildim ancak stil dosyaları (CSS) erişilebilir gelmedi; bu yüzden **marka renklerinin hex kodlarını tahmin edip yazmıyorum**. Aşağıdaki değerler geçici yer tutucudur. Gerçek değerler Prompt 2 ile siteden çıkarılacak (Antigravity'nin tarayıcı ajanı veya tarayıcı geliştirici araçları ile).

**Token yapısı (tema dosyasında olacak):**

- `primary`, `primaryDark`, `primaryLight`: marka ana rengi ve tonları (TODO: verify)
- `secondary` / `accent`: ikincil vurgu (TODO: verify)
- `background`, `surface`, `border`: zemin, kart, çizgi
- `textPrimary`, `textSecondary`, `textOnPrimary`
- `success`, `warning`, `error`, `info`: durum renkleri (marka dışı, standart)

**Sitede görülen arayüz örüntüleri (tasarıma yansıtılacak):** Üstte logo + dil seçimi (tr/en/bg/ro), belirgin "HIZLI RANDEVU AL" ve "E-SONUÇ" eylemleri, 3 hastane seçimi (Çerkezköy, Çorlu, Kapaklı), tıbbi birimler listesi, doktorlar, sağlık köşesi, anlaşmalı kurumlar, sade ve açık zeminli kurumsal görünüm. Ana ekranda bu hızlı eylemler öne çıkarılmalı.

## 5. Ana Prompt (Prompt 0): Projeyi başlatma

Antigravity'de yeni bir ajan oturumu açıp ilk olarak bunu verin.

```
Rol: Kıdemli React Native ve Node.js mühendisisin. Bu depoda çalışırken .agents/skills/react-native/SKILL.md içindeki kuralları her zaman uygula.

Proje: Optimed Sağlık Grubu için hasta mobil uygulaması (iOS + Android). Hastaneler: Çerkezköy, Çorlu, Kapaklı. Uygulama; randevu, sonuçlar, kampanya/indirim, online ödeme, anlaşmalı kurum portalı, içerik akışı, hasta yakını ve yapay zekâ destekli sağlık hizmetleri sunacak.

Teknik kararlar (değiştirme):
- Monorepo: apps/mobile (Expo + React Native + TypeScript strict), apps/api (NestJS + Prisma), packages/shared (Zod şemaları), infra (docker-compose)
- Veritabanı: lokal PostgreSQL (Docker). Mobil uygulama veritabanına doğrudan bağlanmaz; yalnızca API ile konuşur.
- Harici sistemler (BizMed HBYS, ödeme, SMS, WhatsApp, PACS, AI) henüz bağlı değil: her biri için interface + Mock uygulama yaz, seçimi .env ile yap. Gerçek bilgi yoksa uydurma, docs/integration-questions.md dosyasına soru olarak ekle.
- Marka renkleri optimed.com.tr sitesinden alınacak; doğrulanana kadar tema token'larına TODO: verify yaz.
- Arayüz Türkçe, kod İngilizce.

Çalışma şekli: Önce dosya yapısını ve adım planını çıkar, bana göster. Plan benden onay alınca ilk adıma geç. Her adım sonunda typecheck/lint/test çalıştır ve sonucu raporla. Şimdilik KOD YAZMA, sadece planı çıkar.
```

## 6. Adım Adım Promptlar

Her adımı ayrı oturumda/ayrı görevde, bir önceki adım tamamlanıp çalıştıktan sonra verin.

### Prompt 1: Monorepo ve lokal PostgreSQL

```
SKILL.md kurallarına uy. Monorepo iskeletini kur: apps/mobile (Expo, TypeScript strict, Expo Router), apps/api (NestJS, Prisma), packages/shared. Workspaces yapılandır, ortak ESLint/Prettier/tsconfig ekle.
infra/docker-compose.yml ile PostgreSQL (kalıcı volume, healthcheck) kur. apps/api/.env.example oluştur (DATABASE_URL, JWT_SECRET, HBYS_DRIVER=mock, SMS_DRIVER=mock, PAYMENT_DRIVER=mock, AI_DRIVER=mock yer tutucularıyla).
API'de /v1/health endpoint'i yaz (veritabanı bağlantısını da kontrol etsin). README'ye: kurulum, veritabanını başlatma, API'yi ve mobil uygulamayı çalıştırma adımlarını (Android emülatör için 10.0.2.2, gerçek cihaz için LAN IP notuyla) yaz.
Bitirince çalıştır: docker compose up, API start, health çağrısı, mobil typecheck. Sonuçları raporla.
```

### Prompt 2: Tema ve marka renkleri

```
Tarayıcı aracını kullanarak https://optimed.com.tr/ sitesini aç. Header, butonlar (HIZLI RANDEVU AL, E-SONUÇ), bağlantılar, kartlar, footer ve logo için gerçek renkleri (CSS computed style / logo dosyası) çıkar. Bulduğun hex değerlerini ve nerede kullanıldıklarını tablo olarak göster.
Sonra apps/mobile/src/theme altında colors.ts, typography.ts, spacing.ts, radius.ts ve index.ts oluştur; açık ve koyu tema desteği ekle. Doğrulayamadığın değerleri TODO: verify ile işaretle, tahmin etme.
Temel UI bileşenlerini yaz (components/ui): Button, Card, Input, Text, Screen, Badge, EmptyState, ErrorState, Skeleton. Hepsi yalnızca tema token'larını kullansın, erişilebilirlik etiketleri olsun. Basit bir stil rehberi ekranı (dev-only) ile bileşenleri göster.
```

### Prompt 3: Veritabanı şeması

```
API için Prisma şemasını yaz: users, patients, patient_relations (yakın-hasta, yetki kapsamı ve onay tarihi ile), hospitals, departments, doctors, appointments, results, prescriptions, campaigns, discount_rules, organizations, organization_members, orders, payments, notifications, content_posts, consents (sürümlü), ai_sessions, audit_logs.
Kurallar: snake_case tablo/kolon, created_at/updated_at, soft delete gereken yerlerde deleted_at, hassas alanlar (TC no) için şifreli saklama stratejisi notu, uygun index'ler.
Migration oluştur ve çalıştır. Seed script yaz: 3 hastane, ~10 bölüm, ~10 sahte doktor, 3 kampanya, 2 kurum. Gerçek kişi verisi kullanma. Şema diyagramını docs/db.md içine Mermaid ile ekle.
```

### Prompt 4: API temeli ve kimlik doğrulama

```
NestJS'de modüller oluştur: auth, users, patients, config. Telefon + SMS OTP akışı: /v1/auth/otp/request, /v1/auth/otp/verify; SmsProvider interface + MockSmsProvider (yalnızca development'ta sabit kod). JWT access + refresh, refresh rotasyonu, rate limiting, global doğrulama pipe'ı, tutarlı hata formatı, audit log interceptor.
rıza (consent) uçları: aydınlatma metni ve açık rıza kayıtları.
Testler: OTP başarılı/başarısız, süre dolumu, yetkisiz erişim. Swagger/OpenAPI dokümanı oluştur.
```

### Prompt 5: Mobil temel akış

```
Expo Router ile yapı kur: açılış/onboarding, giriş (telefon + OTP), rıza ekranı, ana sayfa (tab bar: Ana Sayfa, Randevu, Sonuçlar, Kampanyalar, Profil). Ana sayfada üstte hastane seçici, belirgin HIZLI RANDEVU ve E-SONUÇ kartları, kampanya şeridi.
API client katmanı (axios/fetch), token'ları expo-secure-store'da sakla, oturum yenileme, TanStack Query kur. i18next ile tr varsayılan, en/bg/ro iskeleti. Tüm ekranlarda loading/empty/error/offline durumları olsun. Dokunma alanı ve erişilebilirlik kurallarına uy.
```

### Prompt 6: BizMed adaptörü (mock) ve randevu

```
HbysClient interface'ini tanımla: hastaneleri/bölümleri/doktorları listele, boş slotları getir, randevu oluştur/iptal et, hasta eşleştir. MockHbysClient yaz (gerçekçi ama sahte veri). HBYS_DRIVER=mock|bizmed ile seçimi .env'den yap; BizmedHbysClient için sadece boş iskelet ve TODO bırak.
API: /v1/hospitals, /v1/departments, /v1/doctors, /v1/appointments/slots, /v1/appointments (CRUD). Mobil: hastane > bölüm > doktor > tarih/saat seçimi > onay akışı, randevularım listesi, iptal. Bu adımda öğrendiğin tüm bilinmeyenleri docs/integration-questions.md dosyasına ekle.
```

### Prompt 7: Sonuçlar, reçeteler ve belgeler

```
Results ve prescriptions için API + mobil ekranlar yaz (listeleme, detay, PDF görüntüleme, geçmiş değer grafiği). Veri HbysClient üzerinden gelsin (mock). Hasta yakını yetkisi varsa yakının sonuçlarını görebilsin; yetki kontrolünü ve audit log'u unutma. Reçete ekranında ilaç saatleri için yerel bildirim hatırlatıcı ekle.
```

### Prompt 8: Kampanya ve indirim motoru

```
discount_rules için kural motoru yaz: koşullar (hizmet/bölüm, hasta grubu, kurum, tarih aralığı, kullanım limiti, uygulama kullanımı, işlem geçmişi) ve etkiler (yüzde/tutar). Çakışmada öncelik ve birleştirme kuralları. Servis: verilen sepet/hizmet için uygulanabilir indirimleri hesaplasın. Birim testlerle (en az 15 senaryo) doğrula.
Admin için basit uçlar (/v1/admin/campaigns). Mobilde kampanyalar ekranı ve sipariş özetinde indirim gösterimi. Kampanya bildirimi için notifications tablosuna hedefli gönderim kuyruğu ekle.
```

### Prompt 9: Kurum portalı

```
anlaşmalı kurum akışı: organizations, organization_members, kurum bazlı indirim kuralları. Çalışan doğrulama: kurum listesi içe aktarma (CSV) ve tek kullanımlık kod ile doğrulama. Doğrulanan kullanıcıya kurum indirimleri kayıt ve ödemede otomatik uygulanır. Kuruma özel karşılama ekranı. Kurum bazlı kullanım/indirim raporu için /v1/admin/organizations/:id/reports. Kişisel veri minimizasyonuna dikkat et: kurum yalnızca toplu rapor görsün.
```

### Prompt 10: Ödeme (adaptörlü)

```
PaymentProvider interface'i ve MockPaymentProvider yaz: ödeme başlat, 3D Secure yönlendirme sonucu, doğrula, iade. orders ve payments tabloları, idempotency anahtarı, webhook uç noktası iskeleti. Kart verisi API'de ve veritabanında ASLA tutulmaz; sadece sağlayıcı referansı saklanır. Ödeme sonrası HbysClient.postPayment çağrısı için kuyruklu, yeniden denemeli iş yaz (mock). Mobilde ödeme özeti, ödeme sonucu ve makbuz ekranları. Gerçek sağlayıcı seçilince eklenecek alanları .env.example'a yaz.
```

### Prompt 11: İçerik akışı, bildirim ve WhatsApp

```
Instagram benzeri içerik akışı: content_posts (görsel/metin, kategori, hastane), mobilde dikey akış, kategori filtresi, beğeni/kaydetme. Admin için içerik oluşturma uçları. Bildirim: expo-notifications ile token kaydı, segment bazlı gönderim. WhatsApp: WhatsappClient interface + mock; uygulamada "WhatsApp ile iletişim" butonu (wa.me bağlantısı ile başlangıç), ilgili birime yönlendirme menüsü. Pazarlama/analitik olayları yalnızca rıza varsa gönderilsin.
```

### Prompt 12: Hasta yakını

```
Hasta yakını ekleme: davet kodu/onay akışı, yetki kapsamı (randevu, sonuç, ilaç) ve süre, hastanın istediği zaman iptal etmesi. Yakın profil değiştirici (kendim / yakınım). Tüm erişimler audit_logs'a yazılsın. Çocuk (18 yaş altı) hesapları için ebeveyn yetkisi senaryosunu ayrı ele al. Testleri yaz.
```

### Prompt 13: Yapay zekâ modülleri

```
AiProvider interface + MockAiProvider yaz. Prompt şablonları apps/api/src/ai/prompts altında sürümlü olsun. Modüller: (1) akıllı randevu asistanı (şikâyet soruları > bölüm/doktor önerisi), (2) randevu öncesi dijital triyaj (yapılandırılmış özet > doktor notu olarak HbysClient'a), (3) sonuç açıklama, (4) yemek fotoğrafından tahmini kalori, (5) kişiselleştirilmiş öneri.
Zorunlu güvenlik: teşhis/tedavi yok, her ekranda uyarı metni, acil belirtide 112 yönlendirmesi, kimlik bilgilerinin anonimleştirilmesi, çıktıların ai_sessions'a kaydı. Acil durum ve prompt injection için testler yaz.
```

### Prompt 14: Güvenlik ve KVKK denetimi

```
Tüm depoyu şu açılardan incele ve bulguları öncelik sırasıyla raporla (kod değiştirmeden önce bana göster): gizli anahtar sızıntısı, loglarda kişisel veri, yetki atlama (IDOR), rate limiting, input doğrulama, rıza olmadan çalışan izleme, hassas verinin cihazda saklanması, bağımlılık açıkları (npm audit). Ardından onayımla düzeltmeleri uygula ve test ekle.
```

### Prompt 15: Yayına hazırlık

```
EAS Build yapılandırması (development/preview/production), app.config.ts ile ortam bazlı API adresi, uygulama ikonu/splash, mağaza için gizlilik beyanı ve hesap silme akışı, Sentry entegrasyonu (kişisel veri göndermeyecek şekilde), uçtan uca duman testi senaryosu. Yayın öncesi kontrol listesini docs/release-checklist.md olarak yaz.
```

## 7. Kullanım İpuçları

- Her prompt'u **bir önceki bitip çalıştıktan sonra** verin; ajan sapma gösterirse "SKILL.md'yi tekrar oku ve kurallara uy" demeniz yeterlidir.
- Büyük adımlarda ajandan önce plan isteyin (Prompt 0'daki gibi), onaylayıp devam edin.
- Gerçek API bilgileri geldiğinde ilgili adaptörün gerçek sınıfını yazdıran ayrı bir prompt verin; arayüz hazır olduğu için uygulama kodu değişmez.
- Gerçek hasta verisini geliştirme ortamında kullanmayın.
- Mağaza yayını öncesi KVKK, aydınlatma metni, tıbbi yazılım niteliği ve e-Muayene mevzuatı için hukuki görüş alın.
