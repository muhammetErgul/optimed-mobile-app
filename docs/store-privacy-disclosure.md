# Mağaza Gizlilik Beyanı (App Store & Google Play)

**Son güncelleme:** 19 Aralık 2026  
**Amaç:** Apple App Store Privacy Nutrition Labels ve Google Play Data Safety formları doldurulurken kod tabanıyla birebir uyumlu referans sağlamak.

> Canlıya çıkış öncesi hukuk birimi ve KVKK sorumlusu tarafından onaylanmalıdır. Açık sorular için [entegrasyon soruları](./integration-questions.md) ve [yayın kontrol listesi](./release-checklist.md) belgelerine bakın.

## Veri Toplama ve Kullanım Özeti

| Kategori | Örnek Veriler | Amaç | Kullanıcıyla İlişkilendiriliyor mu? | Üçüncü Taraf Reklam / İzleme | İsteğe Bağlı mı? |
| --- | --- | --- | --- | --- | --- |
| İletişim Bilgileri | Cep telefonu numarası, ad-soyad, e-posta (isteğe bağlı) | Kimlik doğrulama (SMS OTP), randevu ve hasta profili | Evet | Hayır | Telefon zorunlu, e-posta isteğe bağlı |
| Sağlık ve Tıbbi Bilgiler | Randevular, laboratuvar/radyoloji sonuçları, reçeteler, dijital triyaj notları (HBYS kaynaklı) | Sağlık hizmeti sunumu ve hasta bilgilendirmesi | Evet | Hayır | Yalnızca `explicit_consent` onayı ile |
| Tanımlayıcılar | Cihaz push token'ı, opak kullanıcı kimliği | Bildirim teslimatı (izin verilirse) | Evet | Hayır | İsteğe bağlı |
| Tanılama / Hata Kayıtları | Hata sınıfı ve kişisel veriden arındırılmış (`scrubbed`) yığın izi (Sentry) | Kararlılık ve hata izleme | Hayır (`user` alanı temizlenir) | Hayır | Yalnızca `SENTRY_DSN` tanımlıysa etkin |
| Kullanım Analitiği | Kişisel veri içermeyen ekran/kampanya etkileşim olayları | Ürün iyileştirme | Evet (sunucu erişim izniyle) | Hayır | Yalnızca `analytics` / `marketing` rızasıyla |

## Güvenlik ve Veri Koruma Önlemleri

- **Aktarım güvenliği:** Üretim (`production`) ve önizleme (`preview`) derlemelerinde `app.config.ts` ve `resolveApiBaseUrl` yalnızca `https://` adreslerini kabul eder; Android'de `usesCleartextTraffic=false` ve `allowBackup=false`, iOS'ta ATS zorlaması etkindir.
- **Cihazda saklama:** Oturum belirteçleri (refresh token) `expo-secure-store` (iOS Keychain / Android Keystore) içinde tutulur; access token yalnızca bellekte kalır.
- **PII temizlemeli hata izleme:** Hem API (`sentry-scrubber.ts`) hem mobil (`src/lib/sentry.ts`) TC kimlik no, telefon, e-posta, JWT/Bearer belirteçleri, yetkilendirme başlıkları ve sağlık metni alanlarını gönderim öncesinde `[REDACTED]` ile temizler.
- **Rıza kapısı:** `HealthConsentGuard` güncel sürümdeki `privacy_notice` ve `explicit_consent` onayı olmadan sağlık uç noktalarına erişimi sunucu tarafında (`403 consent_required`) engeller.

## Hesap ve Veri Silme Yolu

- **Uygulama içi silme yolu:** `Profil > KVKK ve Gizlilik > Hesabımı Sil` (`DELETE /v1/auth/account`).
- **Silme davranışı:** Kullanıcı hesabı kapatılır (`deletedAt`), tüm refresh/push token'lar iptal edilir veya silinir, aktif rızalar ve hasta yakını ilişkileri sonlandırılır; hasta profilindeki doğrudan kimlik bilgileri (`firstName`, `lastName`, `email`, `birthDate`, şifreli/hash TC) temizlenir.
- **Yasal saklama:** Sağlık ve finansal mevzuat ile KVKK ispat yükümlülüğü kapsamında salt-ekleme (append-only) denetim (`audit_logs`) kayıtları anonim/kısıtlı biçimde saklanır.

## Mağaza Formlarına Girilecek Bağlantılar (Canlı Öncesi Onaylanacak)

- **Gizlilik politikası URL:** `https://optimed.com.tr/kvkk` (hukuk onaylı güncel metin doğrulanmalı)
- **Destek / KVKK e-posta:** `kvkk@optimed.com.tr` (canlı iletişim kanalı doğrulanmalı)
- **Harici hesap silme web talebi URL'i (Google Play):** Hukuk/operasyon ekibinden alınacak web talep bağlantısı eklenmeli.
