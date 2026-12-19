# Patient Relative Access Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add revocable, time-limited, consented access for adult relatives and a separately handled guardian flow for minors.

**Architecture:** Extend the existing shared patient contracts, `PatientsModule`, `PatientAccessService`, and profile selector rather than introducing a second relationship system. Keep clinical authorization server-side; add read-only relative appointment access and preserve own-account-only appointment writes.

**Tech Stack:** NestJS, Prisma, PostgreSQL, Zod, Expo Router, React Native, TanStack Query, i18next, Jest, Supertest.

**Spec:** `docs/superpowers/specs/2026-12-16-patient-relative-access-design.md`

## Global Constraints

- The mobile app communicates only with the API; it never connects to PostgreSQL.
- Do not add dependencies or collect/store TC kimlik numbers or legal documents in this MVP.
- Store only a keyed hash for invitation codes; never log or return a raw code after initial creation.
- Clinical access requires an active relation, recorded patient approval, an unexpired permission, and the required scope.
- Invitation codes expire 24 hours after creation; adult permissions are 30, 90, or 365 days, defaulting to 90 days.
- Guardian access is self-attested for MVP, restricted to a patient under 18, and expires on the patient's 18th birthday; formal verification is a production-release gate.
- Relatives may read appointments only; create, reschedule, and cancel remain available only to the patient's own account.
- Audit relationship changes and clinical access without placing invite codes or clinical content in audit metadata.

## Review Focus

- **A code is claimed twice or after 24 hours:** exactly one claim succeeds and stale codes cannot create access; cover in the claim e2e tests.
- **A relative accesses data before approval:** `pending` relations never appear in accessible patients or clinical endpoints; cover in API e2e tests.
- **A relation lacks a requested scope or is revoked:** direct API calls are denied even if the mobile client sends a patient ID; cover results, prescriptions, and appointments e2e tests.
- **A permission or guardian link reaches its expiry boundary:** access is denied at/after expiry, including the 18th birthday; cover with time-controlled service tests.
- **Sensitive details enter audit records:** verify raw invite codes and clinical content do not appear in audit rows; cover in API e2e tests.

---

## File Structure

- Modify `packages/shared/src/patient.ts` and create `packages/shared/src/patient.test.ts` for relationship request/response contracts and validation.
- Create `apps/api/src/patients/patient-relations.service.ts` and `.spec.ts` for invitation, approval, revocation, and dependent workflows.
- Modify `apps/api/src/patients/patients.controller.ts` and `patients.module.ts` to expose audited routes.
- Create `apps/api/test/patient-relatives.e2e-spec.ts` for full authorization and audit behavior.
- Modify `packages/shared/src/appointment.ts`, `apps/api/src/appointments/appointments.controller.ts`, `appointments.service.ts`, and `appointments.module.ts` for scoped relative reads.
- Extend `apps/api/test/appointments.e2e-spec.ts` for relative appointment reads and denied writes.
- Modify `apps/mobile/src/services/patientService.ts`; create `apps/mobile/src/features/patients/usePatientRelations.ts`.
- Create `apps/mobile/app/relatives/index.tsx`; modify `apps/mobile/app/_layout.tsx` and `apps/mobile/app/(tabs)/profile.tsx`.
- Modify `apps/mobile/src/services/appointmentService.ts`, `apps/mobile/src/features/appointments/useAppointments.ts`, and `apps/mobile/app/(tabs)/appointments.tsx` for selected-patient read-only appointment context.
- Add relationship/guardian/action labels to all five locale files under `apps/mobile/src/i18n/locales/`.
- Reuse `PatientAccessService`, `PatientContextBar`, current schemas, audit interceptor, and existing `PatientRelation` columns; add a migration only if implementation proves an existing column insufficient.

## Tasks

### Task 1: Define and test patient-relative contracts

**Files:**
- Modify: `packages/shared/src/patient.ts`
- Create: `packages/shared/src/patient.test.ts`

**Interfaces:**
- `createRelativeInvitationSchema`: `relationType`, non-empty `scopes`, and `expiresInDays` limited to `30 | 90 | 365`.
- `claimRelativeInvitationSchema`: required, bounded invitation `code`.
- `createDependentPatientSchema`: patient profile fields including a required birth date and non-empty scopes.
- Relationship response schemas expose only the fields needed by the patient to review pending requests or manage active access.

- [x] **Step 1: Write failing schema tests** for the three allowed permission durations, empty scopes, missing/oversized codes, and required child birth date.
- [x] **Step 2: Run the focused shared test and confirm it fails** because the schemas do not exist.

Run: `npm run test --workspace @optimed/shared`

- [x] **Step 3: Add the minimal Zod schemas and exported types** in `packages/shared/src/patient.ts`.
- [x] **Step 4: Run the focused test and shared typecheck.**

Run: `npm run test --workspace @optimed/shared`

Run: `npm run typecheck --workspace @optimed/shared`

Expected: valid requests parse; invalid scope/duration/code/birth-date inputs reject.

### Task 2: Implement invitation, approval, revocation, and guardian APIs

**Files:**
- Create: `apps/api/src/patients/patient-relations.service.ts`
- Create: `apps/api/src/patients/patient-relations.service.spec.ts`
- Modify: `apps/api/src/patients/patients.controller.ts`
- Modify: `apps/api/src/patients/patients.module.ts`
- Create: `apps/api/test/patient-relatives.e2e-spec.ts`

**Interfaces:**
- `POST /v1/patients/relatives/invitations`: authenticated patient creates one-time code with relation type, scopes, and access duration; returns raw code once.
- `POST /v1/patients/relatives/claim`: authenticated relative submits code; relation stays pending, links the claimant, and consumes the code.
- `GET /v1/patients/relatives/pending`: patient lists claimed requests for their own patient profile.
- `POST /v1/patients/relatives/:id/approve` and `/reject`: only the patient owner can decide a pending request.
- `DELETE /v1/patients/relatives/:id`: patient owner revokes an active relation.
- `POST /v1/patients/dependents`: parent creates a no-login patient profile and an active guardian relation whose expiry is the child's 18th birthday.
- `getGuardianExpiry(birthDate: Date, now: Date): Date | null` returns the UTC start of the 18th birthday only when the child is still under 18; the service rejects `null`.

- [x] **Step 1: Write failing unit tests** for `getGuardianExpiry` when the child is under 18 and on/after the 18th birthday boundary.
- [ ] **Step 2: Run the focused API unit test and confirm it fails** because the helper is not implemented.

Run: `npm run test --workspace @optimed/api -- --runInBand patients/patient-relations.service.spec.ts`

- [x] **Step 3: Write failing e2e tests** for create/claim/pending/approve, denied pre-approval access, duplicate and expired code claims, reject/revoke, allowed scopes, guardian under-18 creation, and denial for an adult birth date.
- [x] **Step 4: Run only the new e2e test and confirm expected failures.**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand test/patient-relatives.e2e-spec.ts`

- [x] **Step 5: Implement `getGuardianExpiry` and its adult-date guard** in `patient-relations.service.ts`; rerun the focused unit test.
- [x] **Step 6: Implement relationship service methods** using cryptographic random code generation, keyed hashing, a transaction/conditional update for one-time claims, existing patient ownership checks, a 24-hour code window based on `createdAt`, and `expiresAt` for permission expiry.
- [x] **Step 7: Add audited controller routes and DTO schemas.** Set `req.auditPatientId` for the target patient; do not attach body values or raw invitation codes to audit metadata.
- [x] **Step 8: Run the new e2e tests and API typecheck.**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand test/patient-relatives.e2e-spec.ts`

Run: `npm run typecheck --workspace @optimed/api`

Expected: all relation state transitions and authorization cases pass; no raw code is stored or audited.

### Task 3: Apply the appointments scope to read endpoints

**Files:**
- Modify: `packages/shared/src/appointment.ts`
- Modify: `apps/api/src/appointments/appointments.controller.ts`
- Modify: `apps/api/src/appointments/appointments.service.ts`
- Modify: `apps/api/src/appointments/appointments.module.ts`
- Modify: `apps/api/test/appointments.e2e-spec.ts`

**Interfaces:**
- `ListAppointmentsQuery` gains optional UUID `patientId`.
- GET `/v1/appointments` and GET `/v1/appointments/:id?patientId=...` resolve the requested patient through `PatientAccessService` with the `appointments` scope.
- Existing appointment write methods continue resolving only the authenticated user's own patient record.

- [x] **Step 1: Write failing e2e tests** proving a scoped relative can list/read appointments, a relation without `appointments` scope is denied, and a relative cannot cancel or create an appointment for another patient.
- [x] **Step 2: Run the focused appointments e2e tests and confirm relative access fails** before implementation.
- [x] **Step 3: Extend the shared query schema and inject `PatientAccessService`** into the appointments service through `PatientsModule`.
- [x] **Step 4: Implement scoped list/detail reads and keep audited patient IDs accurate.**
- [x] **Step 5: Run appointments e2e tests and API typecheck.**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand test/appointments.e2e-spec.ts`

Run: `npm run typecheck --workspace @optimed/api`

Expected: patient ownership and scope rules pass; writes remain self-only.

### Task 4: Add mobile relationship management

**Files:**
- Modify: `apps/mobile/src/services/patientService.ts`
- Create: `apps/mobile/src/features/patients/usePatientRelations.ts`
- Create: `apps/mobile/app/relatives/index.tsx`
- Modify: `apps/mobile/app/_layout.tsx`
- Modify: `apps/mobile/app/(tabs)/profile.tsx`
- Modify: all five `apps/mobile/src/i18n/locales/*.ts` files.

**Interfaces:**
- Service functions use the shared Zod schemas for invitation, claim, pending request, approve/reject, revoke, and dependent responses.
- The profile opens a protected relatives-management screen; it reuses `useAccessiblePatients` and refreshes the relevant query keys after mutations.

- [x] **Step 1: Add localized keys for invite creation, code claim, pending approval/rejection, revocation, dependent details, and guardian notice** in each locale; run the locale parity test to verify it fails until all locales are complete.
- [x] **Step 2: Add API service functions and TanStack Query mutations/queries** for the endpoints in Task 2.
- [x] **Step 3: Add a protected management screen** with active relations, pending requests, one-time code display, claim form, revoke action, and a separate child/guardian form with explicit scope selection.
- [x] **Step 4: Link the screen from profile and add the route to the protected stack.**
- [x] **Step 5: Run mobile tests and typecheck.**

Run: `npm run test --workspace @optimed/mobile`

Run: `npm run typecheck --workspace @optimed/mobile`

Expected: all supported locales remain complete; API failures surface through existing error handling; profile data refreshes after each state change.

### Task 5: Connect patient context to read-only appointments

**Files:**
- Modify: `apps/mobile/src/services/appointmentService.ts`
- Modify: `apps/mobile/src/features/appointments/useAppointments.ts`
- Modify: `apps/mobile/app/(tabs)/appointments.tsx`
- Modify: `apps/mobile/src/i18n/locales/tr.ts`
- Modify: `apps/mobile/src/i18n/locales/en.ts`
- Modify: `apps/mobile/src/i18n/locales/bg.ts`
- Modify: `apps/mobile/src/i18n/locales/ro.ts`
- Modify: `apps/mobile/src/i18n/locales/ar.ts`

- [x] **Step 1: Update appointment list fetching and query keys** to include the selected `patientId`.
- [x] **Step 2: Render the existing `PatientContextBar` on the appointments screen** and pass the selected patient ID to the list query.
- [x] **Step 3: Hide booking and cancellation controls for relative context** and show a localized read-only notice; preserve those controls for self context.
- [x] **Step 4: Run mobile tests, typecheck, and changed-file ESLint.**

Run: `npm run test --workspace @optimed/mobile`

Run: `npm run typecheck --workspace @optimed/mobile`

Expected: switching patient changes the appointment query; relative appointment view is read-only.

### Task 6: Run final regression checks

- [ ] **Step 1: Run the complete API and mobile unit suites.**

Run: `npm run test --workspace @optimed/api -- --runInBand`

Run: `npm run test --workspace @optimed/mobile`

- [ ] **Step 2: Run e2e tests, typecheck, and changed-file lint.**

Run: `npm run test:e2e --workspace @optimed/api -- --runInBand`

Run: `npm run typecheck`

Run: `npm run lint`

Expected: all tests and typecheck pass; report any repository-wide lint baseline errors outside the files changed for this feature.
