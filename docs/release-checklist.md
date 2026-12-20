# Yayın Öncesi Kontrol Listesi (Release Checklist)

**Son güncelleme:** 19 Aralık 2026  
**Kapsam:** Prompt 15 kapsamında hazırlanan EAS Build, `app.config.ts`, ikon/splash, hesap silme, sıfır-PII Sentry ve duman testi akışlarının mağaza yayını öncesi doğrulama adımları.

> Bu liste, canlı entegrasyon/hukuk engellerini takip eden [canlıya geçiş hazırlık kontrol listesi](./production-readiness-checklist.md) ile birlikte kullanılmalıdır.

## 1. EAS Build ve Ortam Yapılandırması

- [ ] `apps/mobile/eas.json` içindeki `EXPO_PUBLIC_API_URL` değerleri gerçek staging (`preview`) ve canlı (`production`) HTTPS alan adlarıyla değiştirildi.
- [ ] `apps/mobile/eas.json` içindeki `submit.production` yer tutucuları (`appleId`, `ascAppId`, `appleTeamId`, `google-play-service-account.json`) gerçek mağaza bilgileriyle (CI secret olarak) tanımlandı.
- [ ] `APP_ENV=production` derlemesinin eksik URL, `http://` veya `localhost` verildiğinde `app.config.ts` tarafından durdurulduğu doğrulandı.
- [ ] `development`, `preview` ve `production` paket kimliklerinin (`tr.com.optimed.mobile.dev`, `.preview`, `tr.com.optimed.mobile`) ve deep link şemalarının (`optimed-dev`, `optimed-preview`, `optimed`) birbirinden ayrık olduğu kontrol edildi.
- [ ] Android `allowBackup=false` ve `usesCleartextTraffic=false` ile iOS ATS (`NSAllowsArbitraryLoads=false`) ayarları `preview`/`production` derlemelerinde doğrulandı.

## 2. Marka Görselleri, Erişilebilirlik ve Çoklu Dil

- [ ] `apps/mobile/assets/images/` altındaki `icon.png` (1024×1024), `adaptive-icon.png` (1024×1024), `splash-icon.png` (1024×1024) ve `favicon.png` (48×48) görselleri marka/tasarım ekibi tarafından onaylandı. (Gerekirse yüksek çözünürlüklü final tasarım çıktılarıyla değiştirildi; native splash için `expo-splash-screen` eklentisi EAS derlemesinde etkinleştirildi.)
- [ ] Gerçek iOS ve Android cihazlarda açık/koyu tema, Dynamic Type / font ölçekleme ve Arapça (`ar`) RTL yerleşimi kontrol edildi.
- [ ] `tr`, `en`, `bg`, `ro`, `ar` dillerinde ana akışlar (onboarding, OTP, rıza, randevu, sonuç, ödeme, AI modülleri, gizlilik/hesap silme) gözden geçirildi (`i18n.test.ts` %100 anahtar eşitliği veriyor).

## 3. Gizlilik Beyanı ve Hesap Silme

- [ ] [Mağaza gizlilik beyanı](./store-privacy-disclosure.md) App Store Connect ve Google Play Console formlarına eksiksiz girildi.
- [ ] Canlı gizlilik politikası URL'i (`https://optimed.com.tr/kvkk`), destek e-postası ve Google Play harici hesap silme web bağlantısı çalışıyor.
- [ ] Uygulama içi `Profil > KVKK ve Gizlilik > Hesabımı Sil` akışı iOS, Android ve Web'de test edildi; silinen hesabın eski access/refresh token'larının anında `401`, tekrar giriş denemesinin `403 account_disabled` döndürdüğü doğrulandı.
- [ ] Mağaza inceleme ekibi için kişisel veri içermeyen demo/test hesabı ve inceleme notları hazırlandı.

## 4. Hata İzleme (Sıfır-PII Sentry)

- [ ] Canlı API ve mobil için Sentry projesi, veri saklama bölgesi ve KVKK/DPA sözleşmesi onaylandı (`docs/integration-questions.md`).
- [ ] `SENTRY_DSN` (API) ve `EXPO_PUBLIC_SENTRY_DSN` (mobil) secret/env olarak tanımlandı; `SENTRY_ENVIRONMENT` ve `APP_RELEASE` değerleri ayarlandı.
- [ ] Staging'de yapay bir hata tetiklenerek Sentry paneline TC kimlik no, telefon, e-posta, token, başlık veya sağlık verisi düşmediği doğrulandı.
- [ ] Hata oranı ve 5xx uyarı eşikleri ile nöbetçi ekip bildirim kanalı kuruldu.

## 5. Otomatik ve Manuel Duman Testi (Smoke Test)

- [ ] Otomatik duman testi geçti: `npm run test:smoke --workspace @optimed/api` (health -> katalog -> OTP -> refresh -> rıza kapısı -> profil -> randevu -> dijital triyaj/HBYS not -> sonuç/AI açıklama -> reçete -> sipariş/ödeme/3DS -> hesap silme -> anında iptal).
- [ ] Tüm test paketi geçti: `@optimed/shared`, `apps/api` (`tsc`, `eslint`, unit, e2e), `apps/mobile` (`tsc`, unit + `i18n`).
- [ ] Staging ortamında gerçek sağlayıcı sandbox'larıyla manuel kabul testi tamamlandı:
  - [ ] SMS OTP gönderim/doğrulama ve hız sınırı
  - [ ] Şube bazlı randevu oluşturma, triyaj özeti ve iptal
  - [ ] Laboratuvar/radyoloji sonucu görüntüleme ve PDF açma/geçici dosya silme
  - [ ] Hosted 3D Secure ödeme, webhook imza doğrulama ve iade politikası
  - [ ] Push bildirimi ve WhatsApp yönlendirmesi
  - [ ] 5 AI modülünde uyarı metni, 112 acil yönlendirmesi ve PII temizliği

## 6. Yayın ve Geri Alma (Rollback)

- [ ] DB migration provası staging'de tamamlandı ve yedekten dönüş doğrulandı.
- [ ] API canlı ortamında `NODE_ENV=production`, `THROTTLE_ENABLED=true`, doğru `TRUST_PROXY_HOPS`, `PATIENT_SELF_REFUND_ENABLED=false` ve üretim sürücüleri (`TELEHEALTH_ENABLED`/`TELEHEALTH_DRIVER`, `AD_ATTRIBUTION_DRIVER`, `CMS_DRIVER`) doğrulandı.
- [ ] Kalan eksikler ve adaptör gerekçeleri [roadmap-gaps.md](./roadmap-gaps.md) ile gözden geçirildi.
- [ ] Kademeli yayın (ör. Google Play dahili -> %10 -> %50 -> %100; iOS TestFlight -> aşamalı yayın) planlandı.
- [ ] Kritik hata durumunda API imaj rollback + özellik bayrağı kapatma + mağaza yayını duraklatma sorumluları belirlendi.

**Sürüm:** `0.1.0`  
**Yayın Onayı:** ☐ Onaylandı  ☐ Beklemede  
**Tarih / Sorumlular:**
