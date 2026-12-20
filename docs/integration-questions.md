# Entegrasyon ve ürün soruları

Gerçek bilgi gelene kadar ilgili alanlar mock/yer tutucu ile çalışır. Cevaplar geldikçe işaretleyin.
Canlıya geçişte yapılacak işler için [kontrol listesine](./production-readiness-checklist.md) bakın.

## Kimlik doğrulama ve SMS (Adım 4)

- [ ] **SMS sağlayıcısı kim?** (ör. Netgsm, İletimerkezi, Twilio...) API tipi (REST/SMPP), gönderici adı (başlık) onayı, OTP için ayrı hat/şablon zorunluluğu var mı?
- [ ] **OTP politikası:** Kod süresi (şimdi 5 dk), deneme sınırı (şimdi 5), saatlik SMS bütçesi/limiti ne olmalı?
- [ ] **Giriş yöntemi:** Yalnızca telefon + OTP mi, yoksa TC kimlik no ile hasta eşleştirme de gerekli mi? (Şu an yalnızca telefon.)
- [ ] **Yabancı uyruklu / yurt dışı numaralar:** Desteklenecek mi? (Şu an yalnızca TR cep numaraları: `+90 5XX`.)
- [ ] **Oturum süresi:** Access token 15 dk, refresh token 30 gün (rotasyonlu). Uygun mu? Sağlık verisi için daha kısa süre istenir mi?
- [ ] **Biyometrik kilit** zorunlu mu, isteğe bağlı mı?

## KVKK / Rıza (Adım 4)

- [ ] **Aydınlatma metni ve açık rıza metni:** Hukuk birimi onaylı metin ve sürüm numarası gerekli. Şu an `draft-0` ve `TODO` metinle çalışıyor (`packages/shared/src/consent.ts`).
- [ ] Hangi rızalar **zorunlu** olacak (aydınlatma + sağlık verisi açık rızası)? (Şu an `HealthConsentGuard` güncel sürümdeki `privacy_notice` ve `explicit_consent` onayını sunucu tarafında `/v1/results`, `/v1/prescriptions`, `/v1/appointments`, `/v1/orders`, `/v1/payments` ve `/v1/ai/*` uçlarında zorluyor; eksikse `403 consent_required` döner. Başka ekran veya uç nokta eklenmeli/çıkarılmalı mı?)
- [ ] **Audit log yazma hatasında davranış (`strict: true`):** Sağlık verisi okuma uçlarında erişim kaydı yazılamazsa istek fail-closed (hata) olarak reddediliyor. Canlıda bu davranış mı korunacak, yoksa yüksek erişilebilirlikli ayrı bir audit kuyruğuyla mı desteklenecek?
- [ ] Rıza kayıtları ve audit logları için **saklama süresi** nedir?
- [ ] Hasta kaydı için **veri sorumlusu / VERBİS** bilgisi ve iletişim kanalı (hesap silme talebi) ne olacak?

## BizMed HBYS ve Randevu (Adım 6)

- [ ] **BizMed erişim protokolü ve ağ topolojisi:** BizMed REST/JSON mu, SOAP/WCF mi, yoksa ara bir entegrasyon servisi mi sunuyor? API sunucumuz BizMed'e VPN / IP beyaz listesi / mTLS üzerinden mi erişecek?
- [ ] **Kimlik doğrulama yöntemi:** Statik API anahtarı mı, servis hesabı ile OAuth2 / Bearer token mı, yoksa Basic Auth mu kullanılıyor? Token yenileme süresi nedir?
- [ ] **Şube / hastane kodları:** Çerkezköy, Çorlu ve Kapaklı şubeleri tek bir BizMed kurulumunda şube koduyla mı ayrılıyor, yoksa her hastanenin ayrı bir uç noktası (endpoint) mı var?
- [ ] **Katalog senkronizasyonu (Bölüm ve Hekimler):** Poliklinik ve aktif hekim listesi ne sıklıkla değişiyor? Periyodik önbellek/senkronizasyon süresi (ör. 15 dk / 1 saat) ve hekim fotoğrafı/özgeçmiş kaynağı (BizMed mi, `optimed.com.tr` CMS mi?) ne olmalı?
- [ ] **Hasta eşleştirme (`matchPatient`) kuralı:** BizMed'de mevcut hasta kaydını bulmak ve yeni hasta kartı açmak için zorunlu alanlar nelerdir? (TC Kimlik No + Doğum Tarihi zorunlu mu, yabancı hastalar için Pasaport No / YKN akışı nasıl çalışıyor, aynı telefon numarasına kayıtlı birden fazla aile bireyi varsa nasıl ayrıştırılıyor?)
- [ ] **Randevu takvimi ve slot kuralları:** Muayene süreleri hekim/branş bazlı değişken mi (ör. 10/15/20 dk)? Geçici slot tutma (hold/lock) mekanizması ve BizMed tarafında `idempotency` desteği var mı?
- [ ] **Randevu oluşturma ön koşulları:** Bazı branş veya hekimlerde online randevu öncesi ön ödeme, provizyon (SGK / Özel Sağlık Sigortası / Tamamlayıcı Sigorta) veya yaş/cinsiyet kısıtı kontrolü BizMed tarafından mı dönülüyor?
- [ ] **İptal ve değişiklik kuralları:** Randevu saatine kaç saat kalaya kadar uygulama üzerinden iptal veya saat değişikliği yapılabilir? BizMed dışında (çağrı merkezi / banko / `randevu.optimed.com.tr`) alınan veya iptal edilen randevular için webhook var mı, yoksa sorgu anında canlı mı çekilmeli?


## Sonuçlar (LIS / PACS) ve Reçeteler (Adım 7)

- [ ] **Laboratuvar sonuç formatı (LIS / BizMed):** Sayısal parametre kodları (LOINC mi, BizMed iç tetkik kodu mu?) geçmiş değer grafiğinde nasıl tekilleştiriliyor? Referans aralıkları yaş/cinsiyete göre her sonuç satırında dinamik olarak mı geliyor?
- [ ] **Kritik / panik değer yayım politikası:** Bazı tetkiklerin (ör. patoloji, genetik, panik değer) mobil uygulamada gösterilmeden önce hekim onayı veya gecikmeli yayın (`published_at`) kuralı var mı?
- [ ] **Resmi PDF raporları ve PACS görüntüleri:** Laboratuvar/radyoloji PDF'leri BizMed tarafından hazır imzalı mı dönülüyor? Radyoloji görüntüleri için PACS web görüntüleyiciye tek kullanımlık imzalı bağlantı (signed URL) desteği mevcut mu, yoksa `tetkik.optimed.com.tr` altyapısı mı kullanılacak?
- [ ] **Reçete ve doz saatleri:** BizMed e-Reçete servisinden ilaç kullanım sıklığı (`2x1`, `3x1`, tok/aç karnına) yapılandırılmış alan olarak mı yoksa serbest metin olarak mı geliyor?

## Online Ödeme / Sanal POS ve HBYS Tahsilat (Adım 10)

- [ ] **Ödeme kuruluşu / Sanal POS seçimi:** Hangi ödeme sağlayıcısı veya banka POS'u kullanılacak (ör. iyzico, PayTR, Param, banka ortak ödeme sayfası)? Alt üye işyeri veya hastane şubesi (Çerkezköy / Çorlu / Kapaklı) bazında ayrı POS hesabı / VKN ayrımı var mı?
- [ ] **Kart giriş akışı (Hosted Checkout / WebView):** PCI-DSS kapsamına girmemek için kart bilgileri yalnızca sağlayıcının barındırılan (hosted) 3D Secure sayfasında mı alınacak? Mobil uygulama içi WebView dönüş adresi (`PAYMENT_CALLBACK_URL` / deep link) ne olacak?
- [ ] **Taksit ve iade politikası:** Check-up veya paket hizmetlerde taksit seçenekleri sunulacak mı? Uygulama içinden hasta kendi kendine iptal/iade başlatabilecek mi (`POST /v1/payments/:id/refund` şu an `PATIENT_SELF_REFUND_ENABLED=false` ile kapalı), yoksa iade yalnızca çağrı merkezi / muhasebe onayıyla mı yapılacak?
- [ ] **Webhook ham gövde imzası ve tekrar (replay) koruması:** Seçilen ödeme kuruluşunun imza başlığı adı, ham gövde (`rawBody`) doğrulama algoritması, zaman damgası tolerans penceresi ve işlenen `eventId` kayıtlarının tekilleştirme/saklama süresi ne olacak?
- [ ] **BizMed tahsilat bildirimi (`postPayment`) ve e-Fatura/e-Arşiv:** Online tahsilat tamamlandığında BizMed'de vezne tahsilat kaydı ve e-Arşiv fatura kesimi otomatik mi tetikleniyor? BizMed tarafında `postPayment` için hangi alanlar (sipariş kalem kodu, POS referans no, kurum/kampanya indirim detayı) zorunlu?

## İçerik Akışı, Push Bildirim ve WhatsApp Business (Adım 11)

- [ ] **Resmi WhatsApp Business numarası ve şube ayrımı:** Tüm grup için tek bir kurumsal WhatsApp hattı mı (ör. `444 0 899` / `0850 ...`) kullanılacak, yoksa Çerkezköy, Çorlu ve Kapaklı şubeleri veya uluslararası hasta birimi için ayrı numaralar mı tanımlanacak?
- [ ] **WhatsApp Business API sağlayıcısı:** İleride otomatik şablon mesaj (randevu hatırlatma, kampanya duyurusu) gönderimi için doğrudan Meta WhatsApp Cloud API mi, yoksa yetkili bir BSP (ör. Twilio, Infobip, MessageBird) mi kullanılacak? Onaylı mesaj şablon adları (`templateName`) neler olacak?
- [ ] **Push bildirim altyapısı (FCM / APNs / Expo Push):** Push teslimatı doğrudan Expo Push Service üzerinden mi, yoksa API sunucusundan doğrudan Firebase Cloud Messaging (HTTP v1) + Apple APNs anahtarlarıyla mı yapılacak?
- [ ] **İçerik görselleri (CDN / Object Storage):** Admin panelinden eklenen `content_posts` görselleri hangi depolama alanında (ör. kurumsal S3 uyumlu depolama veya `optimed.com.tr` medya CDN'i) barındırılacak ve maksimum görsel boyutu/oranı (ör. 4:5 veya 1:1) ne olacak?

## Yapay Zekâ Modülleri (Adım 13)

- [ ] **Canlıda AI kullanılacak mı?** 5 modülün (randevu asistanı, dijital triyaj, sonuç açıklama, yemek kalorisi tahmini, kişiselleştirilmiş öneri) tamamı şu an yalnızca mock sağlayıcı (`MockAiProvider`) ile çalışıyor. Canlıya çıkışta modüller kapalı mı kalacak, yoksa hangi AI sağlayıcısı/modeli ve hangi sözleşme kapsamında kullanılacak?
- [ ] **BizMed doktor notu (`submitDoctorNote`):** Randevu öncesi dijital triyaj özetinin hekim ekranına iletilmesi için BizMed tarafında yapılandırılmış not ucu mevcut mu? Hangi alanlar ve boyut limitleri geçerli?
- [ ] **Mobil kamera/galeri erişimi:** Yemek fotoğrafından kalori tahmini modülünde canlı sürümde `expo-image-picker` izinleri ve görsel boyut/format sınırları onaylanacak mı?
- [ ] **Sağlık verilerinin AI sağlayıcısına aktarımı:** Veriler hangi ülkede işlenecek ve saklanacak? Sağlayıcı verileri model eğitimi için kullanıyor mu; saklama süresi, alt işleyenler ve KVKK aktarım şartları nelerdir?
- [ ] **AI oturum kayıtları:** Asistanın girdi/yanıt kayıtları ne kadar süre tutulmalı, kimler hangi amaçla erişebilmeli ve silme talepleri nasıl uygulanmalı?
- [ ] **Klinik güvenlik onayı:** Acil belirti listesi, 112 yönlendirme metni ve desteklenen dillerdeki çeviriler hangi hekim/klinik sorumlusu tarafından onaylanacak? Asistanın yanlış veya belirsiz yanıtlarında izlenecek süreç nedir?
- [ ] **Kullanım sınırları ve maliyet:** Şu an 5 AI ucunun tamamında kullanıcı başına `10 istek/dk` sınırı var. İlk sürümde hangi modüller açılacak; günlük/aylık kota, aylık bütçe alarmı ve sağlayıcı erişilemediğinde kullanıcıya gösterilecek davranış ne olmalı?
- [ ] **Yemek fotoğrafı işleme ve saklama (zero-retention):** `food_calorie` modülü şu an `ai_sessions` tablosunda ham `imageBase64` verisini tutmuyor (yalnızca boyut ve SHA-256 özeti yazılıyor). Gerçek sağlayıcıda sıfır saklama (zero-retention) şartı ve mevcut `1.5 MB` base64 / `2 MB` JSON istek sınırı uygun mu?

## Güvenlik ve Altyapı (Adım 14)

- [ ] **Ters vekil / yük dengeleyici topolojisi (`TRUST_PROXY_HOPS`):** Canlı ortamda API önünde kaç katman proxy / WAF / load balancer bulunuyor? Anonim IP hız sınırlarının ve audit IP özetlerinin doğru çalışması için net değer gerekli.
- [ ] **Bağımlılık yükseltme penceresi (`npm audit`):** Çalışma zamanı `zod` bağımlılığı `4.6.7` sürümüne yükseltildi. Derleme/CLI araç zincirinde kalan major sürüm uyarıları (`prisma`, `effect`, `deepmerge-ts`, `expo`/`minimatch`) hangi bakım penceresinde güncellenecek?

## Yayına Hazırlık ve Mağaza (Adım 15)

- [ ] **Sentry / hata izleme:** Sıfır-PII Sentry zarf göndericisi API ve mobilde hazır (`SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN` tanımsızken kapalı). Canlıda Sentry bulut (EU/US) mu, kendi barındırılan (self-hosted) sunucu mu kullanılacak; KVKK/DPA onayı tamamlandı mı?
- [ ] **Apple / Google mağaza hesapları ve kimlikler:** `apps/mobile/eas.json` için gerçek `appleId`, `ascAppId`, `appleTeamId`, Google Play hizmet hesabı ve harici hesap silme web talep URL'i kimden/ne zaman alınacak?
- [ ] **Marka görselleri ve mağaza varlıkları:** Üretilen başlangıç ikon/splash PNG'leri (`apps/mobile/assets/images/`) onaylanacak mı, yoksa tasarım ekibinden final dosya ve mağaza ekran görüntüleri mi gelecek?

## Faz B — Adaptörü Hazır, Canlı Onay Bekleyen Modüller

- [ ] **e-Muayene (Uzaktan Sağlık):** `apps/api/src/telehealth` ve mobil ekran hazır (`TELEHEALTH_DRIVER=mock`, üretimde mock engelli). Sağlık Bakanlığı uzaktan sağlık mevzuat onayı, WebRTC SDK seçimi (LiveKit / Agora / Jitsi self-hosted), hekim ekranı entegrasyonu ve kalıcı mesaj saklama süresi nedir?
- [ ] **Dijital Reklam / CMS / SEO (Google Ads, Meta CAPI, `optimed.com.tr`):** `apps/api/src/marketing` adaptörleri (`CapiPlaceholderAttributionProvider`, `OptimedWebCmsAdapter`) ve `parseUtmFromUrl` hazır. Kurumsal reklam hesap kimlikleri, izinli attribution politikası (ATT / KVKK), `optimed.com.tr` CMS API erişimi ve UTM şeması ne olacak?
- [ ] **Web Yönetim & Kurum Portalı (`apps/admin`):** Temel portal (`apps/admin`, port `3001`) hazır. Canlıda kurumsal SSO/MFA, barındırma alan adı (HTTPS + IP kısıtı) ve ileri seviye kural/grafik arayüzleri istenecek mi?
- [ ] **Gerçek PACS ve Mobil Kamera (`expo-image-picker`):** `GET /v1/results/:id/pacs-viewer` ve `mealImagePicker.ts` adaptörleri hazır; gerçek BizMed/PACS imzalı görüntüleyici ucu ile mobil kamera/galeri izin metinleri onaylanınca etkinleştirilecek.