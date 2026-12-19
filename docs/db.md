# Veritabanı şeması

Kaynak: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). Tablo/kolon adları `snake_case`, anahtarlar UUID (`audit_logs` hariç: `bigint`). Tüm tablolarda `created_at`/`updated_at`; soft delete (`deleted_at`) kullanan tablolar: users, patients, hospitals, departments, doctors, appointments, results, prescriptions, campaigns, discount_rules, organizations, content_posts.

## Diyagram

```mermaid
erDiagram
  users ||--o| patients : "has profile"
  users ||--o{ consents : gives
  users ||--o{ notifications : receives
  users ||--o{ push_tokens : registers
  users ||--o{ content_post_likes : likes
  users ||--o{ content_post_bookmarks : bookmarks
  users ||--o{ orders : places
  users ||--o{ ai_sessions : runs
  users ||--o{ organization_members : "member of"
  users ||--o{ patient_relations : "relative"
  patients ||--o{ patient_relations : "accessed via"
  patients ||--o{ appointments : has
  patients ||--o{ results : has
  patients ||--o{ prescriptions : has
  patients ||--o{ orders : "billed for"
  hospitals ||--o{ departments : has
  hospitals ||--o{ doctors : employs
  hospitals ||--o{ appointments : hosts
  hospitals ||--o{ content_posts : publishes
  content_posts ||--o{ content_post_likes : "liked via"
  content_posts ||--o{ content_post_bookmarks : "bookmarked via"
  departments ||--o{ doctors : groups
  doctors ||--o{ appointments : attends
  doctors ||--o{ prescriptions : writes
  campaigns ||--o{ discount_rules : defines
  organizations ||--o{ organization_members : has
  organizations ||--o{ campaigns : "targeted by"
  orders ||--o{ payments : "paid by"
  appointments ||--o{ orders : "billed in"
  users ||--o{ audit_logs : "actor"
  patients ||--o{ audit_logs : "subject"
```

## Hassas veri stratejisi

| Alan | Strateji |
|---|---|
| TC kimlik no (`patients`) | Düz metin **saklanmaz**. `national_id_encrypted`: uygulama katmanında AES-256-GCM ile şifreli (anahtar env/KMS'te, koda yazılmaz, anahtar kimliği öneki ile rotasyon). `national_id_hash`: ayrı bir anahtarla HMAC-SHA256, yalnızca birebir arama ve benzersizlik için. İkisi de loglanmaz ve API yanıtına konmaz. |
| Telefon (`users.phone`) | Giriş kimliği olduğu için açık tutulur; loglarda maskelenir. |
| Kart verisi | Hiçbir yerde tutulmaz. `payments` yalnızca sağlayıcı referansını saklar. |
| Sonuç içeriği (`results.values`) | Mümkünse HBYS'ten anlık okunur; önbellek isteğe bağlıdır, loglanmaz. |
| Kurum çalışan listesi | Yalnızca anahtarlı hash (`employee_ref_hash`) saklanır. |
| Hasta yakını davet kodu | Yalnızca hash (`invite_code_hash`). |
| AI girdisi | Kimlik bilgisinden arındırılmış metin (`input_redacted`). |
| Push cihaz jetonu (`push_tokens.token`) | Teslimat için saklanır; loglanmaz ve API yanıtlarında geri döndürülmez. |

## Notlar

- `consents` ekleme-yalnızca mantığında çalışır; rıza geri alma `revoked_at` ile yapılır.
- `audit_logs` güncellenmez/silinmez; kişisel veri **değeri** içermez, yalnızca kim/ne zaman/hangi kaynak.
- `discount_rules.conditions` JSON'dur; doğrulama şeması `packages/shared` içinde Zod ile Prompt 8'de eklenecek.
- `patient_relations`: `scopes` (randevu/sonuç/reçete), `consented_at` (onay tarihi), `expires_at`, `revoked_at`, `is_guardian` (18 yaş altı veli yetkisi).
- Idempotency: `appointments`, `orders`, `payments` üzerinde `idempotency_key` benzersizdir.
- Geliştirme seed'i şube kataloglarını ayrı tutar: Çerkezköy 38, Çorlu 32, Kapaklı 26 bölüm. Seed tekrar çalıştırıldığında yalnızca seed kaynaklı eski bölüm kayıtları pasifleştirilir; ilişkili kayıtlar silinmez.

## Migration

- Oluşturma: `npm run prisma:migrate:dev --workspace @optimed/api -- --name <ad>`
- Uygulama: `npm run prisma:migrate:deploy --workspace @optimed/api`
- Prisma "down" migration üretmez. Geri alma için her migration klasöründe `down.sql` bulunur (`prisma migrate diff` ile üretilir); gerekirse elle uygulanır ve `_prisma_migrations` kaydı düzeltilir. Yerelde en temizi: `prisma migrate reset`.
- Seed (yalnızca geliştirme, tekrar çalıştırılabilir): `npm run prisma:seed --workspace @optimed/api`. Tüm veriler **kurgusaldır**.
