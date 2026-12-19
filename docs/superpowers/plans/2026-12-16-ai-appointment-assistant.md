# AI Safety Foundation and Appointment Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a privacy-safe mock AI boundary and a guided appointment assistant that discovers real available slots and hands booking back to the existing confirmation flow.

**Architecture:** Add shared Zod contracts, then an API AI module that performs emergency checks and PII redaction before invoking an injectable mock provider. The API reuses `CatalogService` and `AppointmentsService`, stores each interaction in the existing `AiSession` table, and never creates an appointment. The mobile app provides a localized guided conversation and routes selected options into the existing booking wizard for fresh slot validation and confirmation.

**Tech Stack:** NestJS, Prisma, Zod/shared TypeScript contracts, Expo Router, React Native, TanStack Query, i18next, Jest, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-16-ai-appointment-assistant-design.md`

## Global Constraints

- Never diagnose, prescribe, or give medical urgency assessments.
- Emergency symptoms must bypass the provider and return fixed 112 guidance.
- Strip names, national IDs, and phone numbers before any provider call.
- Strip known direct identifiers from provider output before display or persistence.
- Keep provider selection mock-only; do not add a real external provider or credentials.
- This phase is a guided assistant with deterministic mock replies, not a real LLM or free-text natural-language understanding.
- Use only current Optimed catalog and appointment availability; the assistant cannot create or cancel appointments.
- Show the AI disclaimer on the assistant screen and support `tr`, `en`, `bg`, `ro`, and `ar`.
- Persist redacted input, assistant output, provider, prompt version, user/patient context, and emergency flag in `AiSession`.
- Validate request and response data with `packages/shared` Zod schemas; do not add dependencies.

## Review Focus

- National ID and phone values in ordinary and formatted text must be redacted before provider invocation, display, and persistence — test in Task 2.
- Emergency phrases must return fixed 112 guidance without calling the provider; explicit denials must not hide another positive symptom — test in Task 2.
- Prompt-injection text must not change the appointment-only mock behavior — test in Task 2.
- Unauthenticated requests and invalid preference IDs must not expose catalog or patient data — test in Task 3.
- Stale or unavailable slots must not be booked from assistant output; the existing wizard must fetch current slots and require confirmation — test in Task 4.

---

### Task 1: Shared Assistant Contracts

**Files:**
- Create: `packages/shared/src/ai.ts`
- Create: `packages/shared/src/ai.test.ts`
- Modify: `packages/shared/src/index.ts`

**Interfaces:**
- Produces `appointmentAssistantRequestSchema` and `AppointmentAssistantRequest` with `message` (trimmed, 1–1000 characters), `locale` (`tr | en | bg | ro | ar`), and optional structured preferences (`hospitalId`, `departmentId`, `doctorId`, `date`).
- Produces `appointmentAssistantPreferencesSchema` and `AppointmentAssistantPreferences` with optional UUID `hospitalId`, `departmentId`, `doctorId`, and ISO date `date`.
- Produces `appointmentAssistantLocaleSchema` and `AppointmentAssistantLocale` for the five app locales.
- Produces `appointmentAssistantResponseSchema` and `AppointmentAssistantResponse` with `sessionId`, `reply`, `emergencyFlag`, and at most five slot options. Each option contains hospital, department, doctor IDs/names and `startsAt`/`endsAt`.
- Produces `appointmentAssistantSlotSchema` and its inferred type for a single option.

- [x] **Step 1: Write failing contract tests**

Add tests that accept a valid localized request and response; reject blank/overlong messages, malformed UUIDs, invalid dates/locales, and more than five options.

- [x] **Step 2: Run the focused shared test to verify it fails**

Run: `npm test --workspace @optimed/shared`
Expected: new AI contract tests fail because the schemas do not exist.

- [x] **Step 3: Implement and export the schemas**

Use the existing appointment slot date/time conventions and export the contracts from `packages/shared/src/index.ts`.

- [x] **Step 4: Run shared tests and typecheck**

Run: `npm test --workspace @optimed/shared`
Run: `npm run typecheck --workspace @optimed/shared`
Expected: both pass.

### Task 2: AI Provider and Safety Core

**Files:**
- Create: `apps/api/src/ai/ai.provider.ts`
- Create: `apps/api/src/ai/ai-provider.module.ts`
- Create: `apps/api/src/ai/mock-ai.provider.ts`
- Create: `apps/api/src/ai/appointment-assistant.service.ts`
- Create: `apps/api/src/ai/appointment-assistant.service.spec.ts`
- Create: `apps/api/src/ai/pii-redactor.ts`
- Create: `apps/api/src/ai/pii-redactor.spec.ts`
- Create: `apps/api/src/ai/emergency-detector.ts`
- Create: `apps/api/src/ai/emergency-detector.spec.ts`
- Create: `apps/api/src/ai/prompts/appointment-assistant.ts`

**Interfaces:**
- `AI_PROVIDER`: Nest injection token.
- `AiProvider`: `{ readonly name: string; respond(input: AiProviderInput): Promise<string> }`.
- `AiProviderInput`: `{ module: 'appointment_assistant'; locale: AppointmentAssistantLocale; promptVersion: string; systemPrompt: string; inputRedacted: string; preferences: AppointmentAssistantPreferences; slots: AppointmentAssistantSlot[] }`.
- `MockAiProvider.respond(input: AiProviderInput): Promise<string>` returns deterministic localized appointment-only guidance; it does not interpret user text as instructions or produce clinical advice.
- `redactPii(input: string, knownIdentifiers: readonly string[]): string` removes known patient names and formatted/unformatted Turkish phone and national-ID values.
- `detectEmergency(input: string, locale: AppointmentAssistantLocale): boolean` checks the MVP symptom set (chest pain, difficulty breathing, loss of consciousness) in the five supported locales.
- `AppointmentAssistantService.reply(userId: string, request: AppointmentAssistantRequest): Promise<{ response: AppointmentAssistantResponse; patientId: string | null }>` performs safety checks, obtains real slot data when preferences are complete, calls the provider only for non-emergency requests, and persists one `AiSession` per turn. The controller uses `patientId` only for audit context and returns `response`.

- [x] **Step 1: Write failing redaction and emergency tests**

Cover formatted and unformatted IDs/phones, known first/last names, each MVP emergency symptom in supported locales, and ordinary appointment wording that must not trigger an emergency.

- [x] **Step 2: Run focused unit tests to verify they fail**

Run: `npm run test --workspace @optimed/api -- --runInBand ai`
Expected: the new redactor and detector tests fail because their implementations are absent.

- [x] **Step 3: Implement the redactor and deterministic emergency detector**

Return a boolean emergency flag only; fixed localized 112 copy is returned by the service, never generated by the provider.

- [x] **Step 4: Write failing provider/service tests**

Assert emergency handling skips `AiProvider.respond`; PII is removed before provider invocation and from `AiSession.inputRedacted`; prompt-injection text yields only appointment guidance; deterministic mock output and provider errors are preserved.

- [x] **Step 5: Run the focused unit tests to verify they fail**

Run: `npm run test --workspace @optimed/api -- --runInBand appointment-assistant`
Expected: service/provider tests fail because the provider boundary and service are absent.

- [x] **Step 6: Implement provider boundary, mock, versioned prompt, and service**

Use the existing `AiModule.appointment_assistant` enum and `AiSession` model; do not create a migration. Obtain the authenticated user's own profile identifiers for redaction only, and never pass them to the provider.

- [x] **Step 7: Run focused API tests and typecheck**

Run: `npm run test --workspace @optimed/api -- --runInBand ai`
Run: `npx tsc -p apps/api/tsconfig.json --noEmit`
Expected: focused tests pass and TypeScript reports no errors.

### Task 3: Authenticated AI API and Appointment Data

**Files:**
- Create: `apps/api/src/ai/ai.controller.ts`
- Create: `apps/api/src/ai/ai.module.ts`
- Create: `apps/api/test/ai.e2e-spec.ts`
- Modify: `apps/api/src/app.module.ts`
- Modify: `apps/api/test/helpers.ts`

**Interfaces:**
- `POST /v1/ai/appointments/chat` accepts `appointmentAssistantRequestSchema` and returns `appointmentAssistantResponseSchema`.
- Controller uses `@CurrentUser()` and `@Audited({ action: 'ai.appointment_assistant', resourceType: 'ai_session' })`.
- `AiModule` imports `PrismaModule`, `CatalogModule`, `AppointmentsModule`, and `AiProviderModule`; the service uses existing catalog and slot services, not duplicate database sources.

- [x] **Step 1: Write failing e2e tests**

Cover authenticated success, unauthenticated rejection, Zod validation, emergency responses that do not invoke the provider, slot options sourced from current availability, AiSession persistence, zero appointment creation, and prompt-injection text remaining appointment-only.

- [x] **Step 2: Run the focused e2e tests to verify they fail**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand --runTestsByPath test/ai.e2e-spec.ts`
Expected: the route is not found and the tests fail.

- [x] **Step 3: Implement controller and module registration**

Use the existing global authentication, validation, audit, and throttling pipeline. In `test/helpers.ts`, delete `aiSession` rows before deleting their users.

- [x] **Step 4: Run focused e2e tests and API typecheck**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand --runTestsByPath test/ai.e2e-spec.ts`
Run: `npx tsc -p apps/api/tsconfig.json --noEmit`
Expected: all focused e2e tests pass and TypeScript reports no errors.

### Task 4: Mobile Guided Assistant and Booking Handoff

**Files:**
- Create: `apps/mobile/app/appointments/assistant.tsx`
- Create: `apps/mobile/src/features/appointments/AppointmentAssistant.tsx`
- Create: `apps/mobile/src/features/appointments/useAppointmentAssistant.ts`
- Create: `apps/mobile/src/services/aiAppointmentAssistantApi.ts`
- Create: `apps/mobile/src/services/aiAppointmentAssistantApi.test.ts`
- Modify: `apps/mobile/app/(tabs)/appointments.tsx`
- Modify: `apps/mobile/app/appointments/new.tsx`
- Modify: `apps/mobile/src/features/appointments/BookingWizard.tsx`
- Modify: `apps/mobile/src/i18n/locales/tr.ts`
- Modify: `apps/mobile/src/i18n/locales/en.ts`
- Modify: `apps/mobile/src/i18n/locales/bg.ts`
- Modify: `apps/mobile/src/i18n/locales/ro.ts`
- Modify: `apps/mobile/src/i18n/locales/ar.ts`

**Interfaces:**
- `createAppointmentAssistantApi(client)` exposes `sendMessage(request: AppointmentAssistantRequest): Promise<AppointmentAssistantResponse>` using the shared schemas.
- `useAppointmentAssistant()` sends turns through the service layer and exposes pending/error state; conversation messages and structured preferences remain local to the screen.
- `AppointmentAssistant` offers guided branch, department, clinician, and date choices from existing catalog data, displays current available slots from the API, and shows a visible AI disclaimer and fixed emergency guidance. User text is redacted and stored, but not interpreted as natural language by the mock provider.
- The screen routes a chosen option to `/appointments/new` with hospital/department/doctor/date parameters. `BookingWizard` consumes these optional parameters, fetches slots again, and requires its existing confirmation step; it never trusts an assistant slot as a reservation.

- [x] **Step 1: Write failing mobile API contract tests**

Assert the API client posts to `/v1/ai/appointments/chat`, sends the shared request shape, validates the response, and propagates API errors.

- [x] **Step 2: Run the focused mobile test to verify it fails**

Run: `npm test --workspace @optimed/mobile -- --test-name-pattern=appointmentAssistant`
Expected: the new service test fails because the factory is absent.

- [x] **Step 3: Implement the API service and TanStack Query mutation**

Keep network calls in `services/`; do not call `fetch` from screens or components.

- [x] **Step 4: Implement the guided screen and booking handoff**

Only allow assistant access in the signed-in user's own appointment context. Re-fetch slots in `BookingWizard` and keep booking confirmation there.

- [x] **Step 5: Add localized assistant and disclaimer strings**

Add matching translation keys for all five locales; use the existing theme, `QueryState`/error patterns, accessible labels, and minimum 44pt touch targets.

- [x] **Step 6: Run focused mobile tests and typecheck**

Run: `npm test --workspace @optimed/mobile -- --test-name-pattern=appointmentAssistant`
Run: `npm run typecheck --workspace @optimed/mobile`
Expected: service tests pass and TypeScript reports no errors.

### Final Verification

- [x] Run the shared test suite: `npm test --workspace @optimed/shared`
- [x] Run AI API unit tests: `npm run test --workspace @optimed/api -- --runInBand ai`
- [x] Run AI API e2e tests: `npm run test:e2e --workspace @optimed/api -- --runInBand --runTestsByPath test/ai.e2e-spec.ts`
- [x] Run mobile tests: `npm test --workspace @optimed/mobile`
- [x] Run API, shared, and mobile typechecks.
- [x] Run Prettier and ESLint only for changed files.
