---
name: react-native
description: Optimed patient mobile app rules (RN+Expo+TS, Node API, PostgreSQL, BizMed HBYS adapters). Apply before writing/editing any mobile screen, component, theme, API, DB schema, adapter, auth, payment, campaign, corp portal, or AI module.
---

# Optimed Mobile App Rules
Applies to all tasks. Reply to user in Turkish; keep responses concise. If a request conflicts with rules, ask first—never silently violate.

## 1. Context & Monorepo
- Product: Optimed Sağlık Grubu (Çerkezköy, Çorlu, Kapaklı) patient app (iOS+Android, single codebase).
- Lang: Default UI Turkish (i18n-ready: en/bg/ro). Code/vars/commits in English; user-facing text in Turkish.
- Web links (future deep links): `randevu.optimed.com.tr`, `tetkik.optimed.com.tr`.
- Monorepo (npm/pnpm workspaces): `apps/mobile` (Expo+RN+TS), `apps/api` (Node+NestJS/Fastify+TS), `packages/shared` (Zod/types/constants), `infra/` (docker-compose PG, `.env` examples), `docs/` (ADRs/notes), `.agents/skills/`.
- **STRICT:** Mobile NEVER connects directly to PostgreSQL; all data flows via `apps/api`.

## 2. Allowed Stack
- Mobile: Expo (dev build), Expo Router, TS `strict`, TanStack Query, Zustand, React Hook Form + Zod, i18next, `expo-secure-store`, `expo-notifications`.
- API: NestJS, Prisma (or Drizzle), PostgreSQL, Zod/class-validator, JWT (access+refresh), optional Redis.
- New deps: justify, verify active maintenance, confirm existing packages cannot solve it; ask before major deps/arch changes.

## 3. Coding & UI
- TS `strict`; no `any` (unless unavoidable with `// reason:`).
- Functional components + hooks; single responsibility; ≤ ~200 lines/component.
- Feature folders (`features/appointments`, `features/campaigns`); shared UI in `components/ui`.
- Network calls ONLY in `services/` or API client (no `fetch` in screens). Server state: TanStack Query; client state: Zustand.
- Validate all forms & API responses with Zod (`packages/shared`). Handle `loading`, `empty`, `error`, `offline` on every screen. No magic strings/numbers (use `constants`).
- Theme: read colors/typography/spacing ONLY from `apps/mobile/src/theme` (no hardcoded hex). Brand colors from `optimed.com.tr` in `theme/colors.ts`; never invent `TODO: verify` values—ask user or inspect site.
- Support light/dark theme, ≥ 44x44pt touch targets, WCAG AA contrast, dynamic font size, `accessibilityLabel`. Calm, trustworthy healthcare tone; no unnecessary animations.

## 4. Data, API & Adapters
- DB: reversible migrations only (no manual edits). Tables/columns `snake_case`; TS `camelCase`.
- API: versioned (`/v1/...`), validated, paginated lists, consistent errors. Enforce AuthZ + audit log (who/when/what) on all patient-data endpoints. Use idempotency keys on writes (payments, appointments).
- External systems (`HbysClient`, `PaymentProvider`, `SmsProvider`, `WhatsappClient`, `PacsClient`, `AiProvider`): define `interface` + realistic `Mock*` first; switch via `.env` (e.g., `HBYS_DRIVER=mock|bizmed`).
- Never hardcode URLs/keys/secrets; document new env vars in `.env.example`. Log unknown real-API specs in `docs/integration-questions.md` instead of guessing.

## 5. Security, KVKK & AI (Non-Negotiable)
- Health data = special-category PII: minimize collection, logging, and device storage.
- Never log TC ID, phone, or test results (mask if required). Never put real patient data/TC/phone/secrets in code, tests, or seeds.
- Store tokens in `expo-secure-store` (never AsyncStorage). Never store card data in app/DB (provider token/ref only).
- Store versioned consents (aydınlatma, açık rıza, pazarlama) in `consents` table; block marketing/tracking SDKs without consent.
- Relative access requires explicit patient authorization & limited scope. Dev OTP/mock users ONLY when `NODE_ENV=development`.
- AI: never diagnose or prescribe; inform & direct to doctor with visible disclaimer on every AI screen. Emergency symptoms (chest pain, dyspnea, loss of consciousness, etc.) MUST trigger fixed 112 call flow. Strip PII (name/TC/phone) before AI calls. Use `AiProvider`; version prompts in `apps/api/src/ai/prompts`.

## 6. Workflow
- Big tasks: brief plan, split into small independent steps without waiting for approval.
- After each step, run & report: `typecheck`, `lint`, `test`, (API) migrations. Never claim unverified/broken code works.
- No out-of-scope refactoring; list spotted issues separately.
- End each step briefly: changed files, how to test, open questions.
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`).