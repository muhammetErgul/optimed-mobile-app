# Gereksinim Karşılama ve Eksik / İleride Yapılacaklar Haritası

**Son güncelleme:** 19 Aralık 2026  
**Amaç:** 5 ana ürün başlığındaki her maddenin kod tabanındaki mevcut durumunu, neden yer tutucu/mock bırakıldığını ve canlıya çıkış için sonraki adımlarını tek yerde belgelemek.

Açık kararlar için [entegrasyon soruları](./integration-questions.md), canlıya geçiş engelleri için [canlıya geçiş hazırlık kontrol listesi](./production-readiness-checklist.md) ve mağaza yayını için [yayın kontrol listesi](./release-checklist.md) dosyalarına bakın.

## Durum Özeti

| Bölüm | Durum | Açıklama |
| --- | --- | --- |
| 1. Hasta İndirim ve Kampanya Yönetimi | **Hazır (Push sağlayıcısı ve geniş Admin UI sonraki adım)** | İndirim motoru, sepet fiyatlama, segment bildirimi API'si ve temel `apps/admin` portal ekranı hazır. Gerçek FCM/APNs/Expo Push teslimatı bekleniyor. |
| 2. Hasta Kayıt, POS ve Online Ödeme | **Altyapı Hazır (Canlı POS & BizMed bekleniyor)** | OTP giriş, profil, sipariş, 3DS, `postPayment` kuyruğu, hesap silme ve `PATIENT_SELF_REFUND_ENABLED=false` hazır. Canlı POS, `rawBody` webhook ve BizMed ucu bekleniyor. |
| 3. Dijital Pazarlama, Reklam ve İletişim | **Altyapı Hazır (Meta CAPI / Google Ads / CMS hesabı bekleniyor)** | İçerik akışı + kişiselleştirme (`personalized`), WhatsApp yönlendirmesi, rıza kapılı UTM/attribution (`POST /v1/marketing/attribution`), `CapiPlaceholderAttributionProvider` ve `OptimedWebCmsAdapter` hazır. |
| 4. Anlaşmalı Kurum, Çalışan ve Hasta Portalı | **Hazır (SSO ve gelişmiş web grafikler sonraki adım)** | Kurum doğrulama, CSV hashli içe aktarma, otomatik indirim, toplu rapor API'si ve `apps/admin` Kurum Portalı ekranı hazır. |
| 5. Yapay Zekâ, e-Muayene, PACS ve Hasta Yakını | **Altyapı Hazır (Canlı AI / WebRTC / PACS bekleniyor)** | 5 AI modülü, şikâyet->bölüm/hekim yönlendirme, AI öneri->ödeme geçişi, PACS imzalı bağlantı adaptörü (`GET /v1/results/:id/pacs-viewer`), e-Muayene oturum/bekleme odası/sohbet modülü (`apps/api/src/telehealth` + `apps/mobile/app/appointments/telehealth.tsx`), görsel seçici adaptörü (`mealImagePicker.ts`) ve hasta yakını takibi hazır. |

## Neden Bazı Maddeler Mock / Adaptör Olarak Bırakıldı?

1. **e-Muayene (WebRTC / LiveKit)**
   - **Hazır olanlar:** `TelehealthService`, `TelehealthController`, `MockTelehealthProvider`, `LivekitTelehealthProvider` iskeleti, acil belirti -> 112 sistem uyarısı, `HealthConsentGuard`, `strict: true` audit, mobil bekleme odası + mesaj ekranı (`appointments/telehealth.tsx`), üretimde mock engeli (`env.ts`).
   - **Neden canlı değil:** Sağlık Bakanlığı Uzaktan Sağlık Hizmeti mevzuat onayı, WebRTC sağlayıcı seçimi (LiveKit / Agora / self-hosted Jitsi), hekim tarafı istemcisi ve kalıcı `telehealth_sessions` / `telehealth_messages` saklama süreleri henüz netleşmedi.
   - **Sonraki adım:** Sağlayıcı seçildikten sonra Prisma tablolarını oluşturmak, `LivekitTelehealthProvider` içinde imzalı room token üretmek ve hekim web ekranını bağlamak.

2. **PACS Görüntüleyici (DICOMweb)**
   - **Hazır olanlar:** `HbysClient.getPacsViewerUrl`, `GET /v1/results/:id/pacs-viewer` (IDOR & rıza korumalı), radyoloji detayında `"PACS Görüntülerini Aç"` butonu.
   - **Neden canlı değil:** Gerçek `tetkik.optimed.com.tr` veya BizMed PACS tek kullanımlık imzalı URL uç noktası henüz paylaşılmadı.
   - **Sonraki adım:** `BizmedHbysClient.getPacsViewerUrl` metodunu onaylı API sözleşmesine göre uygulamak.

3. **Google Ads, Meta CAPI, SEO ve `optimed.com.tr` CMS**
   - **Hazır olanlar:** `POST /v1/marketing/attribution` (yalnızca aktif `marketing` rızasıyla kaydeder), `GET /v1/admin/marketing/summary`, `POST /v1/admin/marketing/cms-sync` (taslak olarak idempotent içe aktarma), mobilde `parseUtmFromUrl` (`gclid`, `fbclid`, `utm_*`), `apps/admin` sekmeleri.
   - **Neden canlı değil:** Meta Pixel/CAPI token'ı, Google Ads hesap/conversion kimliği, ATT/KVKK aktarım onayı ve `optimed.com.tr` WordPress/CMS REST erişim bilgileri bekleniyor.
   - **Sonraki adım:** `CapiPlaceholderAttributionProvider` ve `OptimedWebCmsAdapter` içlerini gerçek kimlik bilgileriyle doldurmak; deep-link açılışlarında `parseUtmFromUrl` sonucunu otomatik tetiklemek.

4. **Yemek Fotoğrafından Kalori (Kamera/Galeri & Vision AI)**
   - **Hazır olanlar:** `POST /v1/ai/nutrition/estimate` (base64 sıfır saklama), web dosya seçici, `mealImagePicker.ts` adaptörü ve mobil demo görseller.
   - **Neden canlı değil:** Native `expo-image-picker` eklentisi, iOS/Android kamera izin açıklamaları ve gerçek Vision AI sağlayıcı/KVKK onayı bekleniyor.
   - **Sonraki adım:** `expo-image-picker` kurulumunu yapıp `mealImagePicker.ts` içine bağlamak ve `MockAiProvider` yerine gerçek Vision modeli bağlamak.

5. **Web Yönetim & Kurum Portalı (`apps/admin`)**
   - **Hazır olanlar:** Sıfır ek bağımlılıklı TypeScript web sunucusu (`CSP`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`), bellek içi Bearer oturum (`localStorage` kullanılmaz), Kampanyalar, Kurum Portalı (CSV + toplu rapor), İçerik/CMS ve Pazarlama/Attribution sekmeleri.
   - **Neden sade bırakıldı:** Ek bağımlılık/güvenlik açığı eklememek için temel yönetim ekranları kuruldu; canlı kurumsal SSO/MFA, gelişmiş grafik bileşenleri, rol/hesap yönetimi ekranları ve HTTPS barındırma kararı sonraki aşamaya bırakıldı.
   - **Sonraki adım:** İstenirse `apps/admin` üzerinde kurumsal SSO, görsel form oluşturucular (kampanya kural editörü, içerik editörü) ve grafikli raporlar eklemek; canlı ortamda ters vekil (HTTPS + IP kısıtı) arkasına almak.
