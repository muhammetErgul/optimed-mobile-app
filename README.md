# Optimed Sağlık – Hasta Mobil Uygulaması

Monorepo (npm workspaces):

| Yol | Açıklama |
|-----|----------|
| `apps/mobile` | Expo + React Native + TypeScript (strict) + Expo Router |
| `apps/api` | NestJS + Prisma (PostgreSQL) |
| `packages/shared` | Ortak Zod şemaları ve tipler (`@optimed/shared`) |
| `infra` | `docker-compose.yml` (PostgreSQL) |
| `docs` | Mimari notlar, entegrasyon soruları |

Mobil uygulama veritabanına **asla** doğrudan bağlanmaz; yalnızca API ile konuşur.

## Gereksinimler

- Node.js 20+ (22 ile test edildi) ve npm 10+
- Docker Desktop (PostgreSQL için)
- Mobil için: Expo Go veya dev build, Android Studio emülatörü / Xcode simülatörü (opsiyonel)

## 1. Kurulum

```bash
npm install
npm run build:shared          # packages/shared derlenir (API ve mobil bunu kullanır)
```

Ortam dosyalarını oluşturun (gerçek değerleri commit etmeyin):

```bash
# Windows PowerShell
Copy-Item infra/.env.example infra/.env
Copy-Item apps/api/.env.example apps/api/.env
# macOS / Linux
# cp infra/.env.example infra/.env && cp apps/api/.env.example apps/api/.env
```

`infra/.env` içindeki `POSTGRES_*` değerleri ile `apps/api/.env` içindeki `DATABASE_URL` birbiriyle uyumlu olmalıdır. `JWT_SECRET` için en az 32 karakterlik rastgele bir değer girin.

## 2. Veritabanını başlatma

```bash
npm run db:up                 # docker compose -f infra/docker-compose.yml up -d
docker compose -f infra/docker-compose.yml ps   # "healthy" durumunu bekleyin
```

> Makinenizde başka bir PostgreSQL 5432'yi kullanıyorsa (`bind: ... izin verilmeyen` hatası), `infra/.env` içinde `POSTGRES_PORT=5433` yapın ve `apps/api/.env` içindeki `DATABASE_URL` portunu da aynı değere çevirin.

Veriler `optimed_pgdata` adlı kalıcı volume'da tutulur. Durdurmak için `npm run db:down` (veri silinmez). Verileri de silmek için `docker compose -f infra/docker-compose.yml down -v`.

## 3. API'yi çalıştırma

```bash
npm run api:dev               # geliştirme (watch)
# veya
npm run build --workspace @optimed/api && npm run start --workspace @optimed/api
```

Sağlık kontrolü (veritabanı bağlantısını da test eder):

```bash
curl http://localhost:3000/v1/health
# 200 {"status":"ok","database":"ok","timestamp":"..."}
# Veritabanına ulaşılamazsa 503 {"status":"error","database":"error",...}
```

## 4. Mobil uygulamayı çalıştırma

```bash
npm run mobile:start          # Expo dev server
```

Uygulamanın API adresi şu sırayla belirlenir (`apps/mobile/src/constants/config.ts`):

| Ortam | Adres |
|-------|-------|
| Android emülatörü | `http://10.0.2.2:3000` (`10.0.2.2`, bilgisayarın `localhost`'unu gösterir) |
| iOS simülatörü / web | `http://localhost:3000` |
| **Gerçek cihaz** | `localhost` çalışmaz. Bilgisayarınızın LAN IP'sini bulun (`ipconfig` / `ifconfig`) ve `EXPO_PUBLIC_API_URL=http://<LAN-IP>:3000` tanımlayın. Telefon ve bilgisayar aynı Wi-Fi ağında olmalı, güvenlik duvarı 3000 portuna izin vermelidir. |

Örnek (PowerShell): `$env:EXPO_PUBLIC_API_URL="http://192.168.1.20:3000"; npm run mobile:start`

> Not: Android 9+ düz HTTP trafiğini varsayılan olarak engeller. Geliştirme build'lerinde cleartext trafiğine izin verilmesi gerekebilir; production'da yalnızca HTTPS kullanılacaktır.

## 5. Kalite kontrolleri

```bash
npm run typecheck
npm run lint
npm run test                  # birim testleri (veritabanı gerekmez)
npm run test:e2e --workspace @optimed/api   # e2e (ayrı test veritabanı gerekir)
npm run format:check
```

E2E testleri `optimed_test` veritabanını kullanır ve **tablolarını siler**; geliştirme verinize dokunmaz. Bir kez oluşturun:

```bash
docker exec optimed-postgres createdb -U optimed optimed_test
```

`apps/api/.env` içinde `TEST_DATABASE_URL` tanımlı olmalıdır (örnek: `.env.example`). Migration'lar testten önce otomatik uygulanır.

## 6. API dokümantasyonu (Swagger)

Geliştirmede API çalışırken: http://localhost:3000/docs (production'da kapalıdır).

Geliştirme OTP kodu: `MOCK_SMS_FIXED_CODE` (varsayılan `123456`). Yalnızca `NODE_ENV=development|test` ve `SMS_DRIVER=mock` iken geçerlidir; production'da API mock SMS ile başlamayı reddeder.

## Ortam değişkenleri

Tüm değişkenler `apps/api/.env.example` içinde açıklanmıştır. Harici sistemler (HBYS, SMS, ödeme, AI) için `*_DRIVER=mock` kullanılır; gerçek bağlantı bilgileri ileride `.env` ile verilecektir.

## Marka renkleri

`apps/mobile/src/theme/colors.ts` içindeki değerler **doğrulanmamış yer tutuculardır** (`TODO: verify`); optimed.com.tr ile doğrulanana kadar kesin kabul edilmemelidir.
