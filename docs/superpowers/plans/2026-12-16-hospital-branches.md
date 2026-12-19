# Hospital Branch Photos and Departments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the three supplied branch photos and show each hospital's screenshot-sourced department list on a dedicated mobile detail screen.

**Architecture:** Keep `Hospital`/`Department.hospitalId` and the existing public catalog endpoints as the source of truth. Seed the screenshot-derived branch lists in development data, bundle the photos locally in the mobile app, and resolve the selected branch through the existing catalog hooks.

**Tech Stack:** Expo Router, React Native, TypeScript, TanStack Query, i18next, NestJS, Prisma, Jest, `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-16-hospital-branches-design.md`

## Global Constraints

- The mobile app communicates only with the API; it never connects to PostgreSQL.
- Use the existing Expo/React Native, NestJS/Prisma, TanStack Query, and i18next stack; add no dependencies.
- Keep user-facing text localized in `tr`, `en`, `bg`, `ro`, and `ar`.
- Use the existing paginated `/v1/hospitals` and `/v1/departments` endpoints; no schema migration is expected.
- Preserve existing search, map/call, and direct booking behavior in the hospital directory.
- Keep seed data fictional, repeatable, and safe for existing department relations; do not hard-delete old catalog rows.

## Review Focus

- **A branch code not in the directory:** show the not-found state and do not request departments; test the route lookup helper with valid and unknown codes.
- **Hospital catalog request fails or returns no matching hospital:** surface retry/error or empty state and avoid a department request; verify the query is disabled until a hospital ID exists.
- **Department request fails or returns no departments:** show retry or empty state, not a success-shaped empty screen; use the existing `QueryState` behavior.
- **Seed is rerun or old generic departments exist:** no duplicate branch/slug rows; only superseded rows created by this seed (`hbysDepartmentId` prefix `hbys-dept-<branch>-`) are soft-deleted; unit-test slug uniqueness and branch-specific contents.
- **One locale misses new labels:** all five locales must keep the same keys; run the existing i18n parity test.

---

## File Structure

- Create `apps/api/src/catalog/branch-departments.ts` for typed, branch-keyed seed catalog data.
- Create `apps/api/src/catalog/branch-departments.spec.ts` for branch counts, exact names, and unique slugs.
- Modify `apps/api/prisma/seed.ts` to use branch-specific departments and soft-delete superseded seed catalog rows.
- Copy the three source photos into `apps/mobile/assets/images/hospital-cerkezkoy.png`, `hospital-corlu.png`, and `hospital-kapakli.png`.
- Create `apps/mobile/src/constants/hospitalImages.ts` as a static, Metro-compatible photo map keyed by the three hospital codes.
- Create `apps/mobile/src/features/hospitals/findHospitalBranch.ts` for safe route-code lookup.
- Create `apps/mobile/src/features/hospitals/findHospitalBranch.test.ts` to cover valid and unknown route codes.
- Modify `apps/mobile/app/hospitals/index.tsx` to show the matching photo and navigate to branch details without removing existing actions.
- Create `apps/mobile/app/hospitals/[code].tsx` to show branch information and API-loaded departments with loading/error/empty states.
- Modify `apps/mobile/app/_layout.tsx` to register the new protected route.
- Add the detail/action labels to all five `apps/mobile/src/i18n/locales/*.ts` files.
- The existing API catalog service/controller, `useHospitals`, `useDepartments`, and `QueryState` are reused without changes.

## Tasks

### Task 1: Add branch-specific seed catalog data

**Files:**
- Create: `apps/api/src/catalog/branch-departments.ts`
- Create: `apps/api/src/catalog/branch-departments.spec.ts`
- Modify: `apps/api/prisma/seed.ts`

**Interfaces:**
- Produces `BRANCH_DEPARTMENTS`, keyed by `cerkezkoy`, `corlu`, and `kapakli`, each value a readonly list of `{ slug: string; name: string }`.
- `seed.ts` imports this constant and upserts departments under each hospital's existing ID.

- [x] **Step 1: Write failing catalog-data tests.** Assert exactly 38 Çerkezköy, 32 Çorlu, and 26 Kapaklı entries, unique slugs within each branch, exact screenshot labels, and distinguishing items (Çerkezköy's “Evde Sağlık Hizmetleri”, Çorlu's “Estetik, Plastik ve Rekonstrüktif Cerrahi”, Kapaklı's “Ağız ve Diş Sağlığı”).
- [x] **Step 2: Run the focused API test and confirm it fails** because the branch data module does not exist.

Run: `npm run test --workspace @optimed/api -- --runInBand catalog/branch-departments.spec.ts`

- [x] **Step 3: Implement branch data and seed reconciliation.** Add every branch label shown in `docs/designs/screens/optimed-{cerkezkoy,corlu,kapakli}-bolumler.png`. Update seed so each hospital receives only its branch list; upsert by `(hospitalId, slug)`, update `name`/`hbysDepartmentId`, and clear `deletedAt` for listed entries. Set `deletedAt` only on active rows whose `hbysDepartmentId` starts with `hbys-dept-<branch>-` and whose slugs are no longer in that branch list. Do not delete rows or relations.
- [x] **Step 4: Run the focused API test and confirm it passes.**

Run: `npm run test --workspace @optimed/api -- --runInBand catalog/branch-departments.spec.ts`

Expected: branch counts and screenshot-specific labels pass; slugs are unique per branch.

### Task 2: Bundle branch photos and add detail navigation

**Files:**
- Create: `apps/mobile/assets/images/hospital-cerkezkoy.png`
- Create: `apps/mobile/assets/images/hospital-corlu.png`
- Create: `apps/mobile/assets/images/hospital-kapakli.png`
- Create: `apps/mobile/src/constants/hospitalImages.ts`
- Modify: `apps/mobile/app/hospitals/index.tsx`
- Create: `apps/mobile/app/hospitals/[code].tsx`
- Modify: `apps/mobile/app/_layout.tsx`
- Modify: `apps/mobile/src/i18n/locales/tr.ts`
- Modify: `apps/mobile/src/i18n/locales/en.ts`
- Modify: `apps/mobile/src/i18n/locales/bg.ts`
- Modify: `apps/mobile/src/i18n/locales/ro.ts`
- Modify: `apps/mobile/src/i18n/locales/ar.ts`

**Interfaces:**
- `HOSPITAL_IMAGES` maps each existing hospital code to a statically `require`d local `ImageSourcePropType`.
- Detail screen route param is `code`; the screen resolves `HospitalBranchInfo`, calls existing `useHospitals()`, then calls `useDepartments(hospitalId)` only after a matching API hospital ID is available.

- [x] **Step 1: Copy the three supplied hospital photos from `docs/designs/screens` into `apps/mobile/assets/images`** using the filenames above; do not copy the department screenshots into app assets.
- [x] **Step 2: Add static image mapping and update directory cards.** Render each branch's mapped photo with an accessible label, and add a localized “view branch” action to `/hospitals/<code>`. Preserve direct booking, search, maps, and call actions.
- [x] **Step 3: Write and run the branch lookup tests.** `findHospitalBranch(code: string | undefined): HospitalBranchInfo | null` returns the matching directory entry for a known code and `null` for missing/unknown codes.

Run: `npm run test --workspace @optimed/mobile`

- [x] **Step 4: Implement `findHospitalBranch`** in `apps/mobile/src/features/hospitals/findHospitalBranch.ts` and rerun its test.
- [x] **Step 5: Add and register the detail screen.** Display the branch photo and existing directory information; render the departments from `useDepartments` under a localized heading. Handle unknown codes, hospital lookup/loading/error, department loading/error/empty using existing screen components and retry patterns. The department hook must remain disabled until a valid API hospital ID is known.
- [x] **Step 6: Add all new visible labels to each locale** and keep locale key parity.
- [x] **Step 7: Run mobile typecheck, lint, and focused locale/branch tests.** Typecheck and changed-file ESLint pass; the repository-wide lint command still reports 40 errors in untouched `.github/skills/brainstorming/scripts/helper.js` and `server.cjs`.

Run: `npm run typecheck`

Run: `npm run lint`

Run: `npm run test --workspace @optimed/mobile`

Expected: all commands pass, all five locales remain key-complete, and static image `require`s typecheck.

### Task 3: Verify API and mobile integration

**Files:**
- No additional files expected.

- [x] **Step 1: Run the focused API unit suite and mobile unit suite** after both tasks are integrated. API: 8 suites/41 tests passed; mobile: 27 tests passed.

Run: `npm run test --workspace @optimed/api -- --runInBand`

Run: `npm run test --workspace @optimed/mobile`

- [x] **Step 2: Verify final repository typecheck and lint.** Typecheck passes; changed-file ESLint passes. Repository-wide lint remains blocked by the unrelated `.github/skills/brainstorming/scripts` findings noted above.

Run: `npm run typecheck`

Run: `npm run lint`

Expected: all pass. No database migration or live database mutation is required for verification; the seed logic is covered by the branch data tests.
