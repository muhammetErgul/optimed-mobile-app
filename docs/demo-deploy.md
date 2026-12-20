# Ücretsiz Web Demo Yayın Rehberi (Render + Vercel)

Bu rehber, Optimed mobil uygulamasını canlıya geçmeden önce sunum ve tanıtım amacıyla **kalıcı ve ücretsiz bir web bağlantısı** olarak yayınlamak içindir.

## Demo Mimarisi

- **Frontend (Web Demo):** [Vercel](https://vercel.com) üzerinde statik Expo Web çıktısı (`apps/mobile/dist`). Masaüstü tarayıcılarda otomatik olarak ortalanmış telefon çerçevesinde (`maxWidth: 430px`), mobil tarayıcılarda tam ekran açılır.
- **Backend API + PostgreSQL:** [Render](https://render.com) üzerinde `render.yaml` Blueprint ile otomatik kurulan ücretsiz PostgreSQL (`optimed-demo-db`) ve Docker Web Service (`optimed-demo-api`).
- **Otomatik Migration & Seed:** API container'ı her açılışta `prisma migrate deploy` ve idempotent `prisma db seed` çalıştırarak 3 şube, 127 bölüm, 133 gerçek Optimed doktoru (149 şube ataması), 5 dilde kampanya/içerik verilerini ve örnek anlaşmalı kurumu hazırlar.

> [!WARNING]
> **Sadece Tanıtım / Demo Amaçlıdır**
> Demo API, mock SMS/POS/HBYS/WhatsApp/Telehealth sürücüleriyle çalışabilmesi için bilerek `NODE_ENV=development` modunda çalışır. **Kesinlikle gerçek hasta verisi, gerçek TC kimlik numarası veya gerçek ödeme bilgisi girilmemelidir.**

---

## Adım 1 — Render Blueprint (PostgreSQL + Demo API)

1. [Render Dashboard](https://dashboard.render.com) hesabına GitHub ile giriş yapın.
2. **New +** → **Blueprint** seçeneğine tıklayın.
3. Private `optimed-mobile-app` GitHub reposunu seçin (gerekirse Render GitHub uygulamasına repo erişimi verin).
4. Render kök dizindeki `render.yaml` dosyasını otomatik algılar ve şu iki kaynağı oluşturur:
   - `optimed-demo-db` (PostgreSQL, `free`)
   - `optimed-demo-api` (Docker Web Service, `free`, `JWT_SECRET` otomatik üretilir, `DATABASE_URL` otomatik bağlanır)
5. **Apply** butonuna tıklayın ve ilk build/deploy tamamlanana kadar bekleyin.
6. Deploy bittiğinde API adresini kopyalayın (genelde `https://optimed-demo-api.onrender.com`).
7. Tarayıcıda doğrulayın:
   - Sağlık kontrolü: `https://<api-adresiniz>/v1/health` → `200 OK`
   - Swagger API dokümantasyonu: `https://<api-adresiniz>/docs`

---

## Adım 2 — Vercel (Expo Web Arayüzü)

1. [Vercel Dashboard](https://vercel.com/dashboard) hesabına GitHub ile giriş yapın.
2. **Add New…** → **Project** seçeneğine tıklayın.
3. `optimed-mobile-app` reposunu import edin.
4. **Root Directory** ayarını değiştirmeyin (kök dizin boş/varsayılan kalsın; `vercel.json` tüm build komutlarını ve çıktı dizinini otomatik yönetir).
5. **Environment Variables** bölümüne aşağıdaki değişkeni ekleyin:
   - `EXPO_PUBLIC_API_URL` = `https://<api-adresiniz>` *(sonda `/` olmadan, ör. `https://optimed-demo-api.onrender.com`)*
6. **Deploy** butonuna tıklayın.
7. İşlem bitince verilen `https://<proje-adiniz>.vercel.app` bağlantısını sunumda paylaşabilirsiniz.

### İsteğe Bağlı: CORS Kısıtlaması

API'ye sadece kendi demo arayüzünüzden erişilmesini isterseniz Render'da `optimed-demo-api` → **Environment** menüsüne şu değişkeni ekleyin:

- `CORS_ORIGINS` = `https://<proje-adiniz>.vercel.app` *(birden fazla adres için virgülle ayırın)*

Kaydettikten sonra servis otomatik yeniden başlar.

---

## Demo Giriş ve Test Bilgileri

- **SMS ile Giriş / Kayıt:** Herhangi bir `05XX...` cep telefonu numarası girilebilir.
- **Sabit Demo SMS Kodu:** `123456`
- **Örnek Anlaşmalı Kurum Doğrulama:**
  - Kurum kodu: `ORNEK-KURUM-1`
  - Sicil no: `SICIL-1001`
  - Doğrulama kodu: `KURUM-2026`
- **Dil Desteği:** Türkçe (`tr`), İngilizce (`en`), Arapça (`ar`), Bulgarca (`bg`), Romence (`ro`) — dil değiştiğinde arayüz, bölümler, kampanyalar ve Sağlık Köşesi içerikleri birlikte güncellenir.

---

## Önemli Notlar

- **Render Free Uyku Modu:** Ücretsiz plandaki servisler 15 dakika hareketsiz kalınca uykuya geçer ve ilk istekte uyanması **~30–50 saniye** sürebilir. Sunum veya toplantıdan 1 dakika önce `https://<api-adresiniz>/v1/health` adresini tarayıcıda açarak API'yi uyandırmanız önerilir.
- **Ücretsiz PostgreSQL Süresi:** Render ücretsiz PostgreSQL veritabanlarının belirli süre sonunda yenilenmesi gerekir; demo verisi her deploy/yeniden başlatmada `seed.ts` ile otomatik geri yüklenir.
- **Güncelleme:** `main` branch'ine yeni commit push ettiğinizde hem Render hem Vercel otomatik olarak güncel sürümü yayınlar.
