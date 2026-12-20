# Phase 8 — Implementation Roadmap

`Haulr Design OS` · `Version 1.3.43` · `2026-12-19` · Previous: [Phase 7 — Frontend Architecture](./phase-7-frontend-architecture.md) · Next: [Phase 9 — QA Checklist](./phase-9-qa-checklist.md)

The plan for building Phases 1–7 in 16 weeks (8 two-week sprints), plus the single record of build status for every page, section, interaction contract and flow. Status lives here and nowhere else; the blueprints in Phases 1–7 record intent and are never edited to reflect progress (Critical Rules › Scope Preservation).

## Table of Contents

1. [Development Phases](#1-development-phases)
2. [Priority Order](#2-priority-order)
3. [Sprint Breakdown](#3-sprint-breakdown)
4. [Milestones](#4-milestones)
5. [Dependencies](#5-dependencies)
6. [Risk Assessment](#6-risk-assessment)
7. [Technical Debt Prevention](#7-technical-debt-prevention)
8. [Testing Strategy](#8-testing-strategy)
9. [Per-Feature Build Status](#9-per-feature-build-status)
10. [Deployment Readiness](#10-deployment-readiness)
11. [Definition of Ready and Definition of Done](#11-definition-of-ready-and-definition-of-done)
12. [Roles and Responsibilities](#12-roles-and-responsibilities)
13. [Estimation and Capacity](#13-estimation-and-capacity)
14. [Release Management](#14-release-management)
15. [Go/No-Go and Hypercare](#15-gono-go-and-hypercare)
16. [Solo Build Order](#16-solo-build-order) — the active plan

**Active plan.** One engineer builds the end-to-end slice in [§16](#16-solo-build-order), against the mocked backend. Sections 1–15 are the plan for a staffed team; they stay as the product's reference schedule.

**Planning assumptions (staffed plan).**

- **Team:** eight frontend engineers (six on the core track, two on the enterprise track from S2), one QA engineer and one software engineer in test, one product designer working with the owner on per-page visual concepts, and a part-time security engineer from S2.
- **Backend:** delivered by the NestJS team one sprint ahead of each frontend sprint.
- **Dates:** Sprint 1 starts 2026-10-05; Sprint 8 ends 2027-02-05. The two holiday weeks starting 2026-12-21 and 2026-12-28 are excluded, so Sprint 6 runs 2026-12-14 → 2026-12-18 and 2027-01-04 → 2027-01-08.
- **Capacity:** checked in §13.

---

## 1. Development Phases

| Phase | Sprints | Outcome |
| --- | --- | --- |
| A — Foundations | S1 | Route groups, guards, providers, env validation, observability, flags, constants, enums, error taxonomy, core primitives, access pages, system pages, test tooling |
| B — Accounts and onboarding | S2 | Both sides can register, onboard, invite and manage their organisation |
| C — Posting | S3 | Shippers can quote, post and follow loads; operations answer custom quotes; public estimator and home |
| D — Marketplace | S4 | Carriers can search, bid, book and sign; shippers compare bids and tender; compliance can approve carriers |
| E — Execution | S5 | Dispatch, driver workflow, POD capture, live tracking, public tracking |
| F — Money | S6 | Invoices, payment, settlements, quick pay, accessorials, claims, documents |
| G — Communication and dashboards | S7 | Messages, notifications, preferences, help, role dashboards, the carrier dispatch board, driver offline hardening |
| H — Operations and launch | S8 | Internal tools, exception handling, view-as, full QA pass, performance, security and accessibility sign-off |
| **X — Enterprise track** (parallel) | S2–S8 | SSO and SCIM (S2), templates (S3), approvals and bulk import (S4), amendments (S5), audit and data export (S6), reports and integrations (S7), view-as (S8) |

## 2. Priority Order

Priority follows the North Star (Phase 1 §10): a load must be able to go from quote to paid before anything that optimises it. Enterprise capabilities that are purchase preconditions for launch-segment buyers (A9) run in parallel rather than after.

1. **Access and safety:** XS-01, XS-02, XS-13, XF-12, XF-13 (nobody transacts without them; enterprise buyers do not start without SSO).
2. **Core lifecycle:** XF-01 (with XS-18 custom quotes) → XF-02 → XF-05 → XF-06 → XF-07 → XF-09 → XF-10 → XF-11.
3. **Control:** XF-16, XF-15, XS-17 (spend authority, binding amendments, audit).
4. **Market efficiency:** XF-03, XF-04, XF-14, XF-17, XS-09, XS-10.
5. **Resilience:** XF-08, XS-06, offline driver workflow.
6. **Integration and governance:** XS-14, XS-15, XS-16.
7. **Engagement and support:** XS-03, XS-04, XS-05, XS-07, XS-11, XS-12, dashboards XD-01 … XD-08, reports.

## 3. Sprint Breakdown

This breakdown is the staffed plan; the active order is §16. Every page is built from its Phase 4 blueprint, Phase 5 sections and Phase 6 contracts. Before coding a page, its visual concept is produced with the repo's UI skills and approved by the owner (see [IMPLEMENTATION_PROMPT › Visual Design Hand-off](./IMPLEMENTATION_PROMPT.md#visual-design-hand-off)). No story enters a sprint without meeting the Definition of Ready (§11).

### Sprint 1 — Foundations (2026-10-05 → 2026-10-16)

- **Architecture:**
  - Route groups and layouts (Phase 7 §3–4).
  - `PROTECTED_ROUTE_PREFIXES` and internal-role guard in `proxy.ts` (D-7).
  - `appRoutes`, `lib/enums/` and feature constants folders.
  - Env validation (D-9), `instrumentation.ts` and `report-error` (D-10), `lib/flags.ts` (D-11).
  - `withAction`/`withHandler` (D-13), error taxonomy (`errorCopy`, `section-state`, Query retry policy; Phase 7 §28).
  - CSP with nonces and security headers (Phase 7 §19).
  - Announcer and session providers; `section-boundary`.
- **Contracts:** IC-01, IC-02, IC-03, IC-04, IC-07, IC-09, IC-11, IC-12, IC-14, IC-41, IC-51, IC-52, IC-59, IC-60.
- **Pages:** PG-10 (extend), PG-11, PG-12, PG-13, PG-14, PG-15, PG-53, PG-54, PG-55, dashboard redirect.
- **Flows:** XS-01.
- **Decisions to close:** D-2 confirmation; library approvals for forms, testing and observability; `forbidden()` availability (R-08).

### Sprint 2 — Accounts and onboarding (2026-10-19 → 2026-10-30)

- **Contracts:** IC-05, IC-13, IC-15, IC-24, IC-26, IC-38, IC-39, IC-58, IC-63, IC-67.
- **Shared sections:** SH-03, SH-06, SH-13.
- **Pages:** PG-16, PG-17, PG-46, PG-47 (password, MFA, sessions), PG-48, PG-09; enterprise track: PG-60, SC-10.3.
- **Flows:** XS-02, XF-13, XF-12 (carrier side), XS-13.

### Sprint 3 — Posting (2026-11-02 → 2026-11-13)

- **Contracts:** IC-08, IC-19, IC-20, IC-21, IC-22, IC-23, IC-32, IC-40, IC-46, IC-56, IC-57.
- **Shared sections:** SH-01, SH-05, SH-14.
- **Pages:** PG-27, PG-32, PG-26 (collection), PG-40 (SC-40.1, 40.2, 40.3, 40.7, 40.8), PG-05, PG-01, PG-66; enterprise track: PG-57.
- **Flows:** XF-01, XS-10, XS-11, XF-14 (templates), XS-18.

### Sprint 4 — Marketplace (2026-11-16 → 2026-11-27)

- **Contracts:** IC-18, IC-27, IC-28, IC-33, IC-34, IC-61, IC-62.
- **Shared sections:** SH-09.
- **Pages:** PG-33, PG-34, PG-36, PG-28, PG-29, PG-03, PG-04, PG-35 (collection), PG-22, PG-51, PG-40 (SC-40.4, SC-40.17); enterprise track: PG-58, PG-56, SC-48.4.
- **Flows:** XF-02, XF-03, XF-04, XS-09, XF-12 (compliance side), XD-05, XF-16, XF-14 (bulk import).

### Sprint 5 — Execution and tracking (2026-11-30 → 2026-12-11)

- **Contracts:** IC-06, IC-10, IC-25, IC-29, IC-30, IC-31, IC-44, IC-55, IC-66.
- **Shared sections:** SH-02, SH-15.
- **Pages:** PG-37, PG-35 (assignment), PG-20, PG-39, PG-02, PG-40 (SC-40.5, 40.6, 40.12, 40.15, 40.16), PG-26 (map, sharing); enterprise track: PG-64.
- **Flows:** XF-05, XF-06, XF-07, XF-09 (capture), XD-03, XF-15.
- **Map base layer:** approved (MapLibre with Protomaps tiles; Phase 7 §15).

### Sprint 6 — Money (2026-12-14 → 2027-01-08, holiday weeks excluded)

- **Contracts:** IC-42, IC-43, IC-65.
- **Shared sections:** SH-11.
- **Pages:** PG-30, PG-31, PG-38, PG-49, PG-43, PG-44, PG-45, PG-40 (SC-40.9, 40.10, 40.13), PG-23 (SC-23.1 POD queue); enterprise track: PG-62, PG-63.
- **Flows:** XF-09 (verification), XF-10, XF-11, XS-06, XS-08, XS-12, XS-15, XS-17.
- **Library approval needed:** processor SDK.

### Sprint 7 — Communication, dashboards and offline (2027-01-11 → 2027-01-22)

- **Contracts:** IC-16, IC-17, IC-35, IC-36, IC-37, IC-45, IC-50, IC-53, IC-54, IC-68.
- **Shared sections:** SH-04, SH-07, SH-08, SH-10, SH-12.
- **Pages:** PG-41, PG-42, PG-47 (notification preferences), PG-18, PG-19, PG-06, PG-07, PG-08, PG-40 (SC-40.11, 40.14), PG-65; driver service worker caching; enterprise track: PG-59, PG-61.
- **Flows:** XS-03, XS-04, XS-05, XS-07, XD-01, XD-02, XS-14, XF-17.
- **Library approval needed:** charts, product analytics.

### Sprint 8 — Operations and launch (2027-01-25 → 2027-02-05)

- **Contracts:** IC-47, IC-48, IC-49, IC-64.
- **Pages:** PG-21, PG-23 (remaining), PG-24 (including SC-24.4), PG-25, PG-50, PG-52 (including SC-52.4).
- **Flows:** XF-08, XD-04, XD-06, XD-07, XD-08, XS-16.
- **Hardening:** full [Phase 9](./phase-9-qa-checklist.md) pass, load test against NFR-CAP, dependency-failure drills (NFR-AV-4), penetration test remediation (SEC-9), accessibility audit and VPAT (NFR-A11Y-1), cross-browser matrix, go/no-go (§15).

## 4. Milestones

| ID | Milestone | Date | Exit criteria |
| --- | --- | --- | --- |
| M1 | Accounts ready | 2026-10-30 | Both sides register, verify, onboard, invite; guards enforced; SSO tested with Okta and Entra ID in staging; Phase 9 §1, §15 items for access pass |
| M2 | Marketplace alpha | 2026-11-27 | A load goes from quote to booked with signed rate confirmation by a compliance-approved carrier; a 500-row import posts; approvals complete the original action |
| M3 | Lifecycle beta | 2027-01-08 | A load goes from quote to paid and settled, with tracking, POD and an accepted amendment, on the internal test network; audit log shows every step |
| M4 | Launch candidate | 2027-02-05 | All pages Verified; Phase 9 blocking items pass; performance, security and accessibility sign-off; go/no-go passed (§15) |
| M5 | Enterprise ready | 2027-01-22 | SSO enforced with SCIM, approvals, bulk import, templates, amendments, audit export, data export, reports and API keys Verified; security questionnaire answerable from evidence (OPS-5) |

## 5. Dependencies

| Dependency | Needed by | Owner | Fallback |
| --- | --- | --- | --- |
| Backend modules with `@ApiEnvelope` DTOs: auth extensions (MFA, reset, invites), organisations | S1–S2 | Backend | Endpoints and DTOs in `tools/contract/pending-openapi.json`, mock handlers on their contract routes in `lib/mocks/`, fixtures in `lib/data/mocks/` (Phase 7 §11) |
| Identity service: SAML/OIDC, SCIM, domain verification, session policy | S2 | Backend, security | WorkOS test identity provider; Okta and Entra ID developer tenants for spot checks |
| Loads, quotes, custom quote requests, facilities, stats, templates | S3 | Backend | Same mock fallback |
| Bids, tenders, load board search index, compliance, e-signature, approvals, import jobs | S4 | Backend | Same mock fallback; e-signature stubbed with a recorded acceptance |
| Fleet, trips, stop events, positions, tracking tokens, documents, amendments | S5 | Backend | Same mock fallback; positions simulated along seeded routes |
| Invoices, settlements, payments processor, claims, audit store, export jobs | S6 | Backend, finance | Processor sandbox |
| Messages, notifications, metrics, tickets, reporting service, API keys, webhooks, fleet plan and truck availability | S7 | Backend | Same mock fallback |
| Exceptions, admin config, view-as sessions | S8 | Backend | Same mock fallback |
| Library approvals (Phase 7 §15) | S1 forms, tests, observability; approved 2026-10-10: forms, tests, accessible primitives, map base layer, payments, charts, observability, analytics | Maintainer | Build contracts without the library only where the host allows (for example native form handling) |
| Per-page visual concept approval | Before each page starts | Owner, designer | Page is not started until approved |
| `pnpm contract` regeneration after each backend change | Continuous | Frontend | `pnpm contract:check` fails the gate |
| Legal: carrier agreement, shipper terms, privacy notice, DPA, sub-processor list | S2 (agreements), S6 (DPA) | Legal | Launch blocked without them (CMP-4, CMP-7) |
| Penetration test vendor | Booked by S5, executed S7 | Security | Launch blocked on unresolved critical or high findings |
| Counsel confirms the dispatch board's hours design before launch; decided 2026-10-09 from *Montgomery v. Caribe Transport II* (2026), 49 CFR 390.6 and *Sperl v. C.H. Robinson* (CMP-2, CMP-12, CMP-13) | Before M4 | Legal | PG-65 ships without hours until confirmed |

## 6. Risk Assessment

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Backend endpoints lag frontend sprints | High | High | Mock handlers on the contract routes (host rule); DTOs published to the contract one stage ahead, before the backend implements them | Engineering manager |
| R-02 | Library approvals delay forms, maps or tests | Medium | Medium | Request approvals in S1; list alternatives in Phase 7 §15 | Tech lead |
| R-03 | Server Actions serialise reads (D-2) | — | — | Resolved 2026-10-10: D-2 confirmed and widened; all reads go through Route Handlers or Server Components, positions stream over Server-Sent Events | Tech lead |
| R-04 | Map accessibility gaps | Medium | High | Text equivalent is the reference (PP-08); map is additive | Accessibility lead |
| R-05 | Mobile browsers restrict background location | High | High | Tracking prefers ELD; driver web collects only while open; check-call fallback; native app in Phase 1 §16 | Product |
| R-06 | Payments provider not selected in time | — | — | Decided 2026-10-10: Stripe for shipper payments, Triumph for carrier payments; sandbox integrations behind IC-42 | Finance lead |
| R-07 | 66 pages in 16 weeks exceeds capacity | High | High | Capacity check in §13; enterprise track staffed separately; deferral candidates pre-agreed with the maintainer; never deletion | Engineering manager |
| R-08 | `forbidden()` requires an experimental flag in Next.js 16 | — | — | Resolved 2026-10-10: `next.config.ts` enables `experimental.authInterrupts` (and `globalNotFound`) | Tech lead |
| R-09 | Contract drift between backend and frontend | Medium | High | `pnpm contract:check` in CI | Tech lead |
| R-10 | Visual concept approval becomes a bottleneck | Medium | Medium | Concepts produced one sprint ahead for the next sprint's pages | Designer |
| R-11 | Offline replay conflicts with geofence events | Medium | Medium | Server wins; driver told (IC-29) | Tech lead |
| R-12 | Fraud (carrier impersonation) exploits onboarding | Medium | High | Compliance review (PG-51) required before booking; fraud signals (SC-51.3); OFAC screening (CMP-11) | Compliance lead |
| R-13 | Identity-provider variance breaks SSO for some customers | Low | High | WorkOS normalises SAML, OIDC and SCIM across providers; spot-check Okta and Entra ID; diagnostics in SC-60.2; break-glass admin | Security engineer |
| R-14 | Cross-tenant data exposure | Low | Critical | Server-side scoping (SEC-5), automated isolation tests per resource (§8), organisation in query keys (Phase 7 §23), SSB-10 purges | Security engineer |
| R-15 | SOC 2 evidence gaps discovered late | Medium | High | Controls mapped to CI, audit log and access reviews from S1; readiness assessment at M5 | Security engineer |
| R-16 | Poor-quality customer import files flood support | Medium | Medium | Column dictionary, saved mappings, row-level outcomes and a results file (IC-61); import help articles | Product |
| R-17 | Amendments dispute rates rise because carriers feel squeezed | Medium | Medium | Materiality rules, penalty-free cancellation (BR-25), time-to-decision tracked | Product |

## 7. Technical Debt Prevention

- **Gates:** `pnpm type-check`, `pnpm lint`, `pnpm contract:check`, `pnpm test` run in CI on every PR (host hooks are disabled locally, so CI is the gate).
- **ESLint rules** in Phase 7 §20 enforce page composition, file shape, type homes, transport boundaries, `withAction` wrapping and the analytics catalogue; proposed rules added in S1.
- **150-line rule:** any file approaching the limit is split in the same PR.
- **No inline copy or paths:** constants and `appRoutes` only.
- **Feature flag hygiene:** every flag has an owner and removal date (Phase 7 §22); expired flags fail CI.
- **Traceability:** every PR title cites the design OS ID it implements (Phase 7 §16) and updates §9 status.
- **Deviation record:** any departure from Phases 1–7 is recorded as a decision in the phase it changes, with its reason, before merge.
- **Mocks stay in step:** each mock handler changes in the same PR as its contract route; mocks are not removed when the backend ships, because they remain the development and test double (`NEXT_PUBLIC_API_MOCKS`).
- **Dependency hygiene:** automated update PRs weekly; critical vulnerabilities within 7 days (SEC-9).
- **Scope preservation:** unfinished work changes status here; it is never deleted from Phases 1–7.

## 8. Testing Strategy

| Level | Tool | Scope | Target |
| --- | --- | --- | --- |
| Unit | Vitest (installed) | `lib/loads/transitions.ts` against Phase 2 §5, §5.1 and §6 tables, formatters, reducers, schemas, query-string, offline queue, error-class mapping, flags | 90% line coverage in `lib/` |
| Property | fast-check (installed) | State machines (no illegal transition reachable), money formatting, date windows, import row validation | Every state machine |
| Component | Vitest Browser Mode (approved) | Every Phase 6 contract's states, keyboard support and ARIA, in a real browser | Every IC- contract |
| Integration | Vitest with mocks off, so tests exercise the real transport (host rule); the mock router has its own tests | Server Actions and Route Handlers: parsing, error mapping (Phase 4 §2.2), `withAction` guards, version handling (IC-67) | Every action and handler |
| End-to-end | Playwright (proposed) | Every XF- and XS- flow's happy path plus listed failure paths | Every flow in Phase 2 |
| Accessibility | axe with Playwright (proposed) + manual screen reader passes (NVDA + Firefox, VoiceOver + Safari iOS) | Every page, every state class | Zero serious or critical violations; VPAT at launch |
| Performance | Lighthouse CI (proposed) + field RUM | Budgets in Phase 7 §18 | All budgets met at p75 |
| Load | k6 (proposed) against staging | NFR-CAP-1 … 3, NFR-PERF-3 … 5 | Targets met at 1.5× peak |
| Resilience | Dependency failure injection in staging | Pricing, maps, registry, processor, e-signature, SMS each down in turn | Only the dependent capability degrades (NFR-AV-4) |
| Security | OWASP ZAP (proposed) in CI against preview; ASVS L2 checklist; third-party penetration test | SEC-1 … SEC-10 | No open critical or high findings |
| Tenant isolation | Integration suite with two seeded organisations | Every resource: read, list, mutate across tenants | 100% of resources return not found across tenants |
| SSO interop | Staging tenants for Okta, Entra ID, Google Workspace, OneLogin | SAML and OIDC sign-in, SCIM create, update, deactivate | All pass before M1 and M5 |
| Privacy | Automated scan of analytics and error payloads | NFR-PRIV-3 | No PII fields detected |
| Contract | `pnpm contract:check` | Generated contract matches backend | Always green |

## 9. Per-Feature Build Status

### 9.1 Build Status Vocabulary

Every page, section, interaction contract and flow carries exactly one status:

- **Specified** — defined in the blueprints, not yet scheduled.
- **Scheduled** — assigned to a sprint or milestone.
- **In progress** — implementation started.
- **Built** — implemented and merged.
- **Verified** — implemented and passing the Phase 9 checks.
- **Deferred** — deliberately postponed. Carries a reason and a revisit trigger (a date, a milestone, or a dependency).

A feature with no implementation is **Specified**, not absent. Status is never resolved by deletion.

**Stage or sprint.** `Solo n` is a stage of the solo build order (§16), the active plan. `Sn (team plan)` is the staffed plan's sprint, kept for reference on items outside the slice. `Built ahead` marks an item built before its place in the order.

**Baseline as of 2026-09-30:** the starter already contains a sign-in page (`app/auth/login`), login form, session and register route handlers, login/register/logout hooks and a button primitive. Those items are **In progress** (they exist but need Haulr extensions and Phase 9 verification). Everything else is **Scheduled**.

**Update 2026-10-09:**

- **PG-01 Home** was built ahead of its S3 slot at `app/page.tsx`, so it is **In progress** with SC-01.1, SC-01.2 and SC-01.4. Still open: SC-01.2 suggestions use a static list, not IC-05 (`use-location-suggestions`), and SC-01.4 is not yet session-aware. SC-01.3 stays **Scheduled**. The page states product targets, not the network statistics SC-01.3 requires from the `stats` endpoint.
- **PG-10 Sign In** is now identity-first (email, then password), the shape SC-10.3 needs for SSO discovery.

**Update 2026-10-10:**

- **System pages built:** Not Found (PG-53) through `app/global-not-found.tsx` and `(public)/not-found.tsx`; Server Error (PG-54) through `error.tsx` at the app, auth and dashboard levels plus `global-error.tsx`; Access Denied (PG-55) through `app/forbidden.tsx`.
- **Legal (PG-09) built ahead of the slice** at `(public)/legal/[document]/[[...version]]`, with superseded editions, print and the sub-processor list, content in `lib/data/legal/` (D-3).
- **Signed-in landing:** `/dashboard` is an interim holding page (`app/dashboard/`) until the workspace roots exist. The public layout's navigation is session-aware (SC-01.4).
- **Help and support built ahead of the slice:** Help Center and Help Article (PG-06, PG-07) and Contact Support (PG-08), with ticket and feedback mocks; content in `lib/data/help/` and `lib/data/support/` (D-3).
- Built pages need Phase 9 verification and the owner's recorded review (Definition of Done, §11) before they count as Verified. SC-10.2 is **In progress** (`components/auth/auth-links.tsx`). Forgot Password, Reset Password and Verify (PG-12, PG-13, PG-14) are **In progress** with their mock handlers; the MFA challenge (SC-14.2) asks two-step accounts for a code before the session starts (`components/auth/code-challenge.tsx`, `code-step.tsx`). Register's side selection (SC-11.1) and consent (IC-38) are built (`side-picker.tsx`, `consent-check.tsx`). IC-01, IC-02 and IC-03 are **In progress**: `components/ui/input.tsx`, `components/common/board-field.tsx` (label, error wiring with `field-error.tsx`, and reveal), `components/common/error-summary.tsx` and `lib/hooks/use-caps-lock.ts`.

**Update 2026-10-12:**

- **Lane Rate Estimator built ahead of stage 5** (PG-05, XS-10) at `(public)/tools/rate-estimator`: lane query, estimate and basis, lane trend and continue to quote (SC-05.1 … SC-05.4). Anonymous GET route handlers serve places, estimates and the trend (`app/api/places`, `app/api/rate-estimate`, `app/api/rate-estimate/trend`); saving an estimate is a Server Action (D-2). Mocks in `lib/mocks/pricing.ts` and `lib/mocks/geo.ts`, fixtures in `lib/data/mocks/pricing.ts`, copy in `lib/data/quotes/` (D-3).
- **Still open on PG-05** (rechecked 2026-11-18; the date entry is now `DateField`, the rest stands): the location combobox (IC-05) and date entry (IC-08) are built inside `components/estimator/`, not as `components/ui/` primitives over React Aria Components (Phase 7 §15); the trend chart loads with the page rather than after the text direction (SC-05.3); `useSavedEstimates` is not built; the home page's lane form (SC-01.2) picks equipment from a select while the estimator uses a choice group (IC-09).

**Update 2026-11-18:**

- **Stage 2 built** (PG-02, PG-26, PG-40, XF-07). Its pages, sections and contracts are **In progress** until Phase 9 verification and the owner's rendered review make them Verified. Public Tracking at `(public)/track/[token]` (`components/tracking/`, D-14). Shipments at `shipper/loads`: status tabs, search, filters with removable chips, sort, totals, load more, selection with select-all-matching, a map view, bulk tracking links and CSV export jobs. Load Details at `loads/[loadId]`: identity and status, next actions with cancellation terms, stops with instructions editable until dispatch (version-checked, IC-67), coverage, live tracking over Server-Sent Events with check calls, the timeline linked to documents and places, money, documents with uploads, and tracking-link sharing. Fixtures hold 15 loads in every state and 140 past loads (`lib/data/mocks/`).
- **Built ahead:** Accept Invitation (PG-15, SC-15.1, SC-15.2) with driver location consent; tracking share and export (SC-26.3), which lifts the §16 slice limit on export and bulk actions for PG-26; the workspace frame's quick find (IC-50) with its shortcut (IC-49), notifications (IC-53), the idle session warning with refresh (IC-54) and connectivity (IC-55).
- **Stage 0 foundations in code:** route groups with role-guarded `shipper`, `carrier`, `driver` and `(internal)` layouts; `appRoutes` in `lib/app-routes.ts`; error classes and copy in `lib/errors/` with `section-state`, `section-failure` and `section-boundary`; the announcer and session providers; `withAction`; 14 of the 27 `lib/enums/` files; `lib/loads/transitions.ts`; security headers. Since 2026-11-21 the rest exists too: `withHandler` beside `withAction`, wrapping all 47 route handlers; `lib/validations/env.ts` (D-9), the only reader of `process.env`; `lib/flags.ts` (D-11) with its 13 flags and `flags.test.ts`; and `instrumentation.ts` with `report-error.ts` (D-10). Stage 0 is built.
- **Primitives:** `components/ui/` was rebuilt on React Aria Components with `@internationalized/date`, about 55 primitives shown on the dev-only `/primitives` page, and the palette moved to OKLCH with one signal set per tone. Every contract with a built primitive is In progress (§9.5).
- **Map decision changed (2026-11-06):** route lines are native MapLibre line layers under the labels; deck.gl stays a non-interleaved overlay for stops, trucks and the fleet, because deck.gl 9.4's interleaved mode crashes against MapLibre 6 (Phase 7 §15).
- **Still open:** shipper roles still land on the `/dashboard` holding page rather than PG-26 (§16 interim behaviour); SC-01.3 has no stats mock; the 128-character password maximum is not enforced; IC-07 has single select only; document preview (IC-58) and drag and drop (IC-40, IC-68) are not built.

**Update 2026-11-19:**

- **Bulk Load Import built ahead** (PG-56, SC-56.1 … SC-56.4, IC-61, XF-14) at `shipper/loads/import`: file upload, column mapping with a column dictionary, row review and correction, batch pricing and confirmation, progress, results and batch history, and a downloadable template. Shipments filters by import batch (`?batch=`) and links to the import. Route handlers under `app/api/imports/` and `app/api/facilities`, seven Server Actions, `use-bulk-import.ts` and `use-import-actions.ts`; the mock parses spreadsheets with `read-excel-file` (Phase 7 §15).
- **Status catch-up:** XS-07 (help and support ticket) is In progress. Its public pages PG-06 … PG-08 were recorded in 1.3.4 but the flow was missed. A flow is In progress once the page it starts on is built.
- **Still open on PG-56:** the owner's review of the page is pending; saved column mappings (`useImportMappings`) are not built.

**Update 2026-11-21:**

- **Stage 3 built** (PG-65, SC-40.5, SH-15, XF-17, XF-05). The Dispatch Board at `carrier/plan` has the week grid (IC-68, keyboard and pointer moves), conflicts by deadline, open windows linking to PG-33 and PG-34, and truck availability. The assignment dialog is shared with Load Details and includes an inline driver invite (IC-39). Booked → Dispatched now happens only through assignment (BR-09).
- **Stage 4 built** (PG-20, PG-39, XF-06, XF-09). Driver Home and Driver Trip have stop events (IC-29), the directions handoff (IC-31), POD capture with image checks (IC-25), the road route map, trip documents, and the encrypted IndexedDB offline queue with ordered replay. Both pages were rebuilt to the landing page's bar after the owner's review. Not built: SC-39.4 (S5) and messaging dispatch, which waits for SH-04.
- **SH-06 built:** the account standing notice on PG-65, PG-33 and PG-34. Blocking notices can't be dismissed and are announced assertively; warnings are dismissed for the session. Its fix links stay hidden until their pages ship.
- **Stage 7 built** (PG-31, SC-31.1 … SC-31.3, IC-43, XF-10): Invoice Detail at `shipper/invoices/[invoiceId]`, with charge verification, read-only evidence and payment from saved methods held in mock fixtures (no Stripe in the slice). The confirmation is idempotent, and payment returns a remittance file. Load Details links to the invoice once the load is Invoiced. SC-31.4 disputes is S6.
- **Stage 6 built** (PG-33, PG-34, SC-33.1 … SC-33.3, SC-33.5, SC-34.1 … SC-34.4, IC-18, IC-26, IC-27, XF-02). The Load Board at `carrier/load-board` keeps its search in the URL, so the Dispatch Board's Find loads pre-fills it. It has the radius control, results by pay per mile refreshing every 30 s, a map view, and empty states that offer to widen or clear the search. Book Load has the terms, eligibility checks with fix links, the rate confirmation signed by attestation and typed name, idempotent booking, and the handoff to SH-15 assignment. The slice limits hold: booking only, with no bids, watches or saved searches (SC-33.4). Not yet seen in a browser, because the disk was full.
- **IC-51 and IC-58 built.** Breadcrumbs on every workspace page with a parent come from one trail map, by role. List links carry `back`, honoured only under their list, and focus moves to the page heading after a route change. Document preview (PDF in the native viewer; images with zoom and page stepping) sits beside download on Load Details, the PG-31 evidence and the PG-39 trip documents. The ESLint route rule now also catches template-literal hrefs, `router.push`/`replace`/`prefetch` with string paths and `redirect("/…")`. Not yet seen in a browser.
- **Stage 5 finished: Post a Load built** (PG-27, SC-27.1 … SC-27.6, SH-13, IC-15, IC-40, XF-01) at `shipper/loads/new`, on TanStack Form. It has lane and schedule with reorderable stops, freight and equipment, the instant quote with expiry announcements and re-quote, open-market tender only, and review and post with an idempotent submit that hands off to PG-40. Drafts are saved and survive another tab, Back and a hidden tab. Not built: SC-27.5's preferred waterfall (waits for PG-29), SC-27.7 (with PG-66) and view-as read-only (BR-27). Every page in the solo build order is now built; none counts as Verified until Phase 9 and the owner's review.
- **Gaps closed:**
  - `/dashboard` sends each role to its root.
  - SC-01.3 network statistics come from a stats mock, labelled "Sample figures".
  - The 128-character password maximum is enforced.
  - The estimator's place fields use `combobox.tsx`.
  - Both lane forms pick equipment with one radio group (IC-09, the maintainer's choice).
  - The estimator no longer offers a custom quote until SC-27.7 and PG-66 ship. (They shipped on 2026-11-30 and the link is back.)
- **Still open:** the design style for `docs/DESIGN_BRIEF.md`. Built since: the operations read-only plan through the `(fleet)` group; driver position reports, which every position read now prefers; editor names on 412 conflicts (IC-67); and the most-recently-used driver and truck pair, offered in SH-15 but never pre-selected.

**Update 2026-11-24:**

- **After stage 7: Fleet built** (PG-37, SC-37.1, SC-37.2) at `carrier/fleet`, the first of the §16 "after stage 7" candidates. It has vehicles with an equipment filter, an add and edit drawer and version-checked saves; retire with a confirm step, refused while a unit is on a load; drivers with deactivation, refused while on a load; and invitations with resend and revoke. Admins edit vehicles; dispatchers read vehicles and manage drivers. Trucks and drivers saved here feed the Dispatch Board and SH-15 at once. PG-35 My Loads follows after the owner's review of Fleet. The dashboards PG-18 and PG-19 are being planned.

**Update 2026-11-30:**

- **After stage 7: Shipper Dashboard built** (PG-18, SC-18.1 … SC-18.5, SH-08) at `/shipper`. It shows the account standing notice, a setup guide for new organisations, active loads by stage with late counts, and service and spend metrics by period (SH-08 in `metrics-panel.tsx`, spend withheld without price access). The attention queue (SH-07) is shared with PG-19. `/dashboard` now sends shipper roles to `/shipper`, and the breadcrumbs start at Dashboard. Not built: bids, claims and accessorial items, a custom metrics period and a trend chart (visx is approved but not installed).
- **After stage 7: Carrier Dashboard built** (PG-19, SC-19.1 … SC-19.5, SH-07, IC-33) at `/carrier`. The shared attention queue (SH-07) has an inline Assign. It also shows active loads with position age, fleet-wide recommended loads with Book, Watch (IC-33) and Dismiss, the pay outlook, and the account standing notice. No SH-08, by the owner's choice. `/dashboard` now sends carrier dispatchers and admins to `/carrier`. Not reachable yet: tender, counter-offer and amendment items (no source features), pay totals as links (PG-38) and a list of watched loads (PG-36).
- **After stage 7: custom quotes built** (PG-66, SC-66.1 … SC-66.3, SC-27.7, IC-47, XS-18). The Quote Desk at `/ops/quotes` has the queue due-soonest first, polled every 30 s, with a stale notice after 2 minutes. Claim and release are version-checked, and a held request names its holder (IC-47); shortcuts are scoped to the queue. It shows lane evidence and prices against the 8% margin floor and 24-hour validity cap, which the mock enforces too, with an idempotent answer and a shipper notification. On Post a Load, a custom quote is offered when the instant quote can't price, with every request status, and a priced quote drops into the draft. The estimator's low-confidence custom-quote link is back.
- **After stage 7: My Loads built** (PG-35, SC-35.1, SC-35.2) at `/carrier/loads`, the carrier's counterpart of Shipments on the shared data table. It has stage tabs with counts, search, a filter drawer with chips and every filter in the URL (including `needsAssignment`). Assign and reassign go through SH-15, and rows show open or lapsed change requests (linking to the load until PG-64 exists), driver and truck or the assign-by deadline, and last position. It refreshes every 60 s. The Carrier Dashboard links into it. Not yet: the Dispatch Board's conflicts linking in.
- **After stage 7: bidding built** (PG-28, SC-28.1 … SC-28.3, IC-28, XF-03). Compare Bids at `shipper/loads/[loadId]/bids` has bids with reliability, counters, accept and decline. An accept over the spend limit goes to the approver (XF-16), with a `PendingApproval` bid state; the expired, taken and empty states are covered. Carriers bid, counter back and withdraw from PG-34, and the Load Board marks their bid. Load Details links "Compare N bids". Not built: SC-28.4 tender progress (needs PG-29 and XF-04) and e-signature on bid-won loads.
- **After stage 7: Invoices built** (PG-30, SC-30.1 … SC-30.3). It has the payables position with tiles that filter the list, the invoice collection with filters, chips and sort in the URL, and batch payment with per-invoice outcomes and remittance under one idempotency key per batch. Batch payment is desk-only; phones get the read-only list. PG-31's Invoices breadcrumb and the dashboard's invoice-due items link in.
- **After stage 7: Settlements built** (PG-38, SC-38.1 … SC-38.3). It has pay totals that filter the list, the settlement collection with breakdowns (SH-14 with each deduction's reason), and amounts for carrier.admin only. Quick pay quotes the fee, net and arrival before confirming, with one idempotency key (BR-15). Remittances come through the export job. The Carrier Dashboard's pay outlook links in. Not built: SC-38.4 deduction disputes (needs PG-45); the payout-method fix stays text until PG-49.
- **After stage 7: Preferred Carriers built** (PG-29, SC-29.1, SC-29.2, SC-28.4, XF-04). The roster has scorecards and eligibility, with ineligible carriers skipped and named. Lane tender rules have a keyboard-reorderable sequence (IC-40), a 5–120 minute window, an open-market or preferred-only fallback, and version-checked saves (IC-67). Wired in: SC-27.5's tender choice in Post a Load, SC-28.4 tender progress on Compare Bids, and "Tender waiting" on the Carrier Dashboard queue. The mocks run the waterfall over time and hide a tendered load from other carriers. Not yet: a load approved after PG-58 doesn't start its waterfall (approvals aren't built), and tender steps aren't on the load timeline.
- **After stage 7: Messages built** (PG-41, SC-41.1, SC-41.2, SH-04, IC-35, XS-04), with the conversation wired into Load Details (SC-40.11) and Driver Trip's message dispatch (SC-39.7). SH-04 has polite announcements of others' messages, earlier messages loaded in place, read on view, and the composer stating its audience. Sends are optimistic with an idempotency key, with retry and an offline hold. Attachments are scanned, and closed threads are read-only with the reason. Access follows BR-19. New messages notify the other participants and deep-link to the thread.
- **After stage 7: Saved Loads and Searches built** (PG-36, SC-36.1, SC-36.2, SC-33.4, IC-34, XS-09). Watched loads show their booking state, with pay hidden once another carrier books. Saved searches have new-load counts, channel and frequency (IC-34), pause and rename. The Load Board saves the current search and offers to update a saved one when the criteria change, and Book Load has a Watch toggle. The Dispatch Board's conflicts link into My Loads. Not built: actually sending alerts by email or SMS.

**Update 2026-12-09:**

- **After stage 7: Approvals built** (PG-58, SC-58.1 … SC-58.4, IC-62, XF-16) at `shipper/approvals`. It has the approver's queue with evidence (the lane against its 90-day median, carrier reliability), one-press approve, reject with a reason, request changes on posts, the decided history with expiry, and delegation ("cover while away"). Requesters read their own requests. One decision endpoint serves posts, bids and amendments, used by PG-58, Compare Bids and the Shipper Dashboard. An approved post posts and starts its preferred-carrier waterfall; an approved bid books the load. Not built: `accessorial` requests (nothing produces them yet), escalation to all admins at half validity, and SC-40.17 approval status on Load Details.
- **After stage 7: Locations built** (PG-32, SC-32.1, SC-32.2) at `shipper/locations`. The facility collection has type, city and archived filters in the URL. The editor drawer has an address check: when the address can't be verified or geocoding is down, it falls back to placing the pin on the map (IC-30) or typing coordinates. It also has dock hours per weekday with overlap checks, appointment rules, instructions and up to five contacts, with version-checked saves (IC-67). Archive and restore are available, and removal is refused for a facility in use. New facilities appear at once in Post a Load and Bulk Import.
- **After stage 7: Review Amendment built** (PG-64, SC-64.1 … SC-64.4, IC-66, XF-15 response side) at `/loads/[loadId]/amendments/[amendmentId]`. It compares governing and proposed terms field by field, described in words, with materiality and the response deadline, and re-checks the version every 30 s so a revision is stated. Money effect shows the viewer's side only. The carrier accepts with signature evidence (IC-26) or declines with a reason, with penalty-free cancellation offered for material changes; shipper roles withdraw instead. Trip impact states the driver, position age and whether the new appointments are reachable. Lapsed, revised, accepted and awaiting-approval states render, and an amendment awaiting spend approval resolves through PG-58. Load detail (PG-40) and My Loads (PG-35) link to it through the open-amendment banner. Not yet: proposing an amendment (SC-40.16, `useProposeAmendment`).
- **After stage 7: Exception Queue built** (PG-50, SC-50.1 … SC-50.4, IC-48, XF-08) at `/ops/exceptions`. The queue is ordered by risk and refreshes every 15 s, with type, severity and owner filters in the URL and Claim next. The context pane shows the rule and its evidence, the load, both money sides, contacts, history, tracking and the timeline. Agents claim, release and hand off (IC-47, IC-48; a collision names the owner). Resolution actions are re-tender, approve detention, cancel with or without TONU and hold, and an exception resolves with a reason code. Keyboard shortcuts (IC-49) can be switched off. Exceptions come from tracking gaps, late ETAs, lapsed amendments (PG-64), uncovered loads near pickup, carrier cancellations, unassigned drivers, detention and insurance lapses; finance sees only detention and compliance only its own. Not yet: a workspace nav entry for it.
- **After stage 7: Claims built** (PG-44, PG-45, SC-44.1, SC-44.2, SC-45.1 … SC-45.4, SC-31.4, SC-38.4, SC-40.13, XS-06) at `/claims`, `/claims/new` and `/claims/[claimId]`. The collection filters by status, type, whose turn and load, with a waiting-on-you panel; support reads only. Filing starts from a load picker or a load, refuses a closed window (BR-17) and an undelivered load, caps values and attaches evidence from the load's documents. The exchange lets the respondent respond, propose, contest and accept; finance decides or denies. Writes are version-checked (412 on a stale version) and idempotent on replay. An accepted claim credits the invoice and adds a settlement deduction. Invoice lines (SC-31.4) and settlement deductions (SC-38.4) link to dispute, and load detail shows the load's claims (SC-40.13). Not yet: claim-only document storage and claim notifications.
- **After stage 7: Notifications built** (PG-42, SC-42.1, SC-42.2, XS-03 in-app channel) at `/notifications`. The feed has All and Unread, type filters in the URL, day groups and cursor paging (Show older). Items can be marked read one at a time, by selection or all at once, and empty, caught-up, filtered and error states render. Every item opens its subject: an amendment review, approval, exception, invoice, bids, a load-board booking, a thread or the load. The built pages raise their events once from the mock stores (amendments requested, answered and lapsed; approvals requested and decided; bids accepted and declined; tenders offered; invoices issued), and exception hand-off raises one live. The bell gains See all. Not yet: notification preferences (SC-47.3, `useNotificationPreferences`); the settings link waits for PG-47.
- **After stage 7: Profile built** (PG-46, SC-46.1, SC-46.2, XS-11 personal details) at `/profile`. Name, phone and photo save version-checked (IC-67 on a stale save); a photo upload is size-checked and goes through the presigned upload. Names and emails managed by single sign-on read only. An email change asks the user to confirm it's them (password or MFA code) when the sign-in is older than 10 minutes, refuses an address in use, and keeps a pending change with throttled resend and cancel until the verify link confirms it. The account menu gains Profile and Settings. Not yet: view-as read-only, the password change (`useChangePassword`, PG-47) and refreshing the session's name and email before the next sign-in.
- **After stage 7: Shipper Onboarding built** (PG-16, SC-16.1 … SC-16.4, IC-42, XF-13) at `/onboarding/shipper`. Steps live in the URL (`?step=`), each saved on completion, so a closed tab resumes at the saved step on another device. Company and shipping profile, then billing: pay on terms applies for credit (a decline offers prepay without losing entries; a provider outage defers the decision while the other steps continue), or prepay through the processor seam shaped like Stripe's (setup session, attach, then verified, verifying or failed). Team invitations and facilities follow. A sanctions hold shows review pending with the expected time, and another admin's save opens the conflict with both versions. Operations view-as (`?org=`) reads only and never shows payment entry. `/dashboard` sends an organisation that is not yet active to onboarding. Not yet: address suggestions (free text is allowed when suggestions fail).
- **After stage 7: Settings built** (PG-47, SC-47.1 … SC-47.3, XS-13, XS-03 preferences) at `/settings`. Password change; two-step enrolment with a setup key and backup codes shown once, required for some roles (warning and Turn on, no Turn off) and optional for others; sessions with sign out one and sign out all others. Two-step changes and signing out others re-authenticate when the sign-in is older than 10 minutes (the shared `reauth-dialog.tsx`). Single sign-on accounts see a note naming the identity provider instead of password and two-step. Notification preferences set in-app, email and text per event (text hidden without a phone), with quiet hours; critical events keep in-app on, switching in-app off hides that event from the feed and bell, and security changes raise a `securityChanged` notification. User security hooks live in `use-security.ts`, alongside the organisation security hooks PG-60 will add. Not yet: view-as read-only and a QR code for enrolment (needs a library approval).
- **After stage 7: Documents built** (PG-43, SC-43.1, SC-43.2, XS-12 status) at `/documents`. The vault lists the organisation's documents with type, load, party and date filters in the URL, preview and download through fresh signed links, and W-9 access limited to shipper admin, shipper finance and carrier admin (rate confirmations follow BR-05); drivers and staff are refused. Bulk download zips up to 100 documents at once; more runs as a resumable export job (`?export=`). Company documents state status and expiry in words, with reminders at 30, 14 and 3 days and insurance minimums; replacement uploads show progress, keep every version with its review result and name the colleague on a stale replace. Load documents and claim evidence are unchanged. Not yet: the export-ready notification for document zips and nav entries for Documents and Claims.
- **After stage 7: Carrier Onboarding built** (PG-17, SC-17.1 … SC-17.6, XF-12 carrier side) at `/onboarding/carrier`. Authority lookup by USDOT and MC handles found, inactive (BR-03, no workaround), not found, already registered and rate limited; when the registry is down the admin enters details manually for review. Company and capability, then insurance and W-9 through the shared company-document store with rejection reasons; the insurance upload queues offline in its own sealed `haulr-onboarding` store (7-day expiry, purged on sign-out) while the W-9 is never kept on the device. The agreement is signed with evidence (IC-26), and payouts use the processor seam (Triumph) behind re-authentication. Submission lands under review, more information needed, or approved and routed to PG-19. Conflicts name the colleague, and operations view-as (`?org=`) reads only. Booking and bidding stay blocked while onboarding is unfinished (`onboardingIncomplete`) or awaiting approval (`complianceHold`). The compliance side that decides reviews is PG-51, still Specified.
- **After stage 7: Operations Dashboard built** (PG-21, SC-21.1 … SC-21.4, XD-04) at `/ops`, now the landing page for operations and internal admin. Exception volume by type and severity links each count into the Exception Queue with its filter, with Claim next. Coverage risk lists at-risk loads with written risk bands and tender state, and re-tenders a selection (up to 100, idempotent) with per-load outcomes. Tracking health shows the fresh share and the stale loads. Personal throughput covers this shift or the last 7 days (claimed, resolved, median time to resolve). The ops attention queue routes quotes to the Quote Desk and detention to its exception. Everything refreshes every 30 s, paused while hidden; each part states its refresh time, marks itself Stale after 5 minutes and keeps its last values with a retry when a refresh fails. Internal admin reads only; finance is refused. A shared-screen switch hides actions and mutes announcements. Not yet: the background job for re-tendering more than 100 loads.
- **After stage 7: Carrier Vetting Review built** (PG-51, SC-51.1 … SC-51.5, XF-12 compliance side, SH-11 first slice) at `/compliance/carriers/[carrierId]` for `internal.compliance`. Authority and safety refuse approval on an unsatisfactory rating or out-of-service order and ask for a recorded reason on a conditional one; insurance below the minimum is shown against the requirement; identity and fraud signals are marked reviewed one by one. A registry outage shows stale data and allows deferral with a reason; an overdue review states its SLA. Decisions (approve, reject, request information, suspend, reinstate) are version-checked, keeping the reviewer's input when a colleague decided meanwhile, and flow back to PG-17: the onboarding status updates, `complianceHold` lifts on approval or reinstatement, a `complianceChanged` notification reaches the carrier admin, and suspending a carrier with booked loads raises compliance exceptions. Decision history reads the shared audit log (`/api/audit-log`). Compliance can open the carrier's company documents, W-9 included, but not upload. Not yet: the review queue and monitoring events (PG-22) and a nav entry (a Compliance trail exists).
- **After stage 7: workspace navigation built** (Phase 3 §2 and §4) in the workspace frame. Wide screens get a sticky left rail that collapses to icons (remembered); narrower screens open the same list in a drawer from a Menu button, closing on navigation. It is a `Primary` navigation landmark with Work and Shared groups and exactly one `aria-current` link; a load record marks Shipments, My loads or Operations by role. The Work group follows the side in the URL, and people with roles on two sides get Switch workspace. Only built pages are listed; labels reuse each page's title copy. Departures from Phase 3 §4 are noted there.
- **After stage 7: Finance Operations Dashboard built** (PG-23, SC-23.1 … SC-23.5, XD-06) at `/finance`, now finance's home. The POD review queue shows one item at a time with its failed checks and document; verify, or reject with a reason (the carrier dispatcher is notified, `podRejected`), with next and previous, V/X/J/K shortcuts and optimistic removal. Failed payouts state the payee, reason and code, with a confirmed retry that cannot send twice and is hidden when the carrier must update their method. Disputes list claims waiting on finance with links to disputed invoices. Receivables ageing drills each bucket into the invoice list; quick pay shows count, fees and time to pay by period. Finance attention routes detention to the exception desk. Finance reads invoices (PG-30, payment hidden) and gets Finance and Invoices nav entries.
- **After stage 7: Compliance Dashboard built** (PG-22, SC-22.1 … SC-22.3, XD-05) at `/compliance`, now compliance's home with a nav entry that PG-51 pages also highlight. The vetting queue orders carriers by SLA (overdue and near-breach countdowns) with status filters, each row opening PG-51. Monitoring turns expiring, lapsed and rejected documents and authority changes into events; acknowledging one takes a note, is audited into PG-51's history, moves focus to the next event and names the reviewer when someone acknowledged it first. A registry outage states the last fetch time. Affected loads lists booked, undelivered loads of carriers blocked by compliance (BR-18), each with its exception; reinstating clears them and suspending adds them.
- **After stage 7: Support Console built** (PG-24, SC-24.1 … SC-24.4, XD-07, XS-16, IC-64) at `/support-console`, now support's home with a nav entry. The queue states response targets (urgent 15 min, high 2 h, normal 1 business day) with countdowns, status and urgency filters, Take next ticket and claims that name the holder. The conversation runs on the ticket thread with internal notes hidden from requesters, status changes and hand-off with a reason (IC-48). Requester context links the organisation, standing, recent loads, exceptions and prior tickets, with a lookup for unmatched requesters; opening it is audited. View-as starts from a held ticket with a member and a reason: a member-scoped session (at most 60 minutes) with the agent kept as actor, read-only unless the ticket carries write consent, and payment, payout, exports, re-authentication and security changes always refused. A banner names the session with End session; resolution, expiry or ending restores the agent's session, and both ends are audited to the organisation. The `viewAs` flag now defaults on. Not yet: per-control read-only states, the customer's control to grant write consent, the skip link to the banner and analytics events.
- **After stage 7: Audit Log built** (PG-63, SC-63.1, SC-63.2, SH-11, XS-17) at `/settings/audit`. The organisation's audit trail is searchable and filterable over the shared audit store that PG-51's decision history also reads, with entry detail including view-as attribution (the member as actor, the agent as `viewAsBy`). Export runs as an export job and is refused during view-as. Recorded from the code: the worker's report did not reach the docs session.

### 9.2 Flows

| ID | Status | Stage or sprint | ID | Status | Stage or sprint |
| --- | --- | --- | --- | --- | --- |
| XF-01 | In progress | Solo 5 | XD-01 | Specified | S7 (team plan) |
| XF-02 | In progress | Solo 6 | XD-02 | Specified | S7 (team plan) |
| XF-03 | In progress | After stage 7 (S4 team plan) | XD-03 | Specified | S5 (team plan) |
| XF-04 | In progress | After stage 7 (S4 team plan) | XD-04 | In progress | After stage 7 (S8 team plan) |
| XF-05 | In progress | Solo 3 | XD-05 | In progress | After stage 7 (S4 team plan) |
| XF-06 | In progress | Solo 4 | XD-06 | In progress | After stage 7 (S8 team plan) |
| XF-07 | In progress | Solo 2 | XD-07 | In progress | After stage 7 (S8 team plan) |
| XF-08 | In progress | After stage 7 (S8 team plan) | XD-08 | Specified | S8 (team plan) |
| XF-09 | In progress | Solo 4 | XS-01 | In progress | Solo 1 |
| XF-10 | In progress | Solo 7 | XS-02 | Specified | S2 (team plan) |
| XF-11 | Specified | S6 (team plan) | XS-03 | In progress | After stage 7 (S7 team plan) |
| XF-12 | In progress | After stage 7 (S2, S4 team plan) | XS-04 | In progress | After stage 7 (S7 team plan) |
| XF-13 | In progress | After stage 7 (S2 team plan) | XS-05 | Specified | S7 (team plan) |
| XF-14 | In progress | Built ahead (S3–S4 team plan) | XS-06 | In progress | After stage 7 (S6 team plan) |
| XF-15 | In progress | After stage 7 (S5 team plan) | XS-07 | In progress | Built ahead (S7 team plan) |
| XF-16 | In progress | After stage 7 (S4 team plan) | XS-08 | Specified | S6 (team plan) |
| XF-17 | In progress | Solo 3 | XS-09 | In progress | After stage 7 (S4 team plan) |
| | | | XS-10 | In progress | Built ahead (Solo 5) |
| | | | XS-11 | In progress | After stage 7 (S3 team plan) |
| | | | XS-12 | In progress | After stage 7 (S6 team plan) |
| | | | XS-13 | In progress | After stage 7 (S2 team plan) |
| | | | XS-14 | Specified | S7 (team plan) |
| | | | XS-15 | Specified | S6 (team plan) |
| | | | XS-16 | In progress | After stage 7 (S8 team plan) |
| | | | XS-17 | In progress | After stage 7 (S6 team plan) |
| | | | XS-18 | In progress | After stage 7 (S3 team plan) |

### 9.3 Pages

Size: **S** ≈ 2 engineer-days, **M** ≈ 5, **L** ≈ 10, **XL** ≈ 15, excluding shared sections and contracts (§13).

| ID | Page | Size | Status | Stage or sprint | ID | Page | Size | Status | Stage or sprint |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PG-01 | Home | M | In progress | Solo 1 | PG-33 | Load Board | L | In progress | Solo 6 |
| PG-02 | Public Tracking | M | In progress | Solo 2 | PG-34 | Book Load | M | In progress | Solo 6 |
| PG-03 | Carrier Public Profile | S | Specified | S4 (team plan) | PG-35 | My Loads (carrier) | M | In progress | After stage 7 (S4–S5 team plan) |
| PG-04 | Shipper Public Profile | S | Specified | S4 (team plan) | PG-36 | Saved Loads and Searches | S | In progress | After stage 7 (S4 team plan) |
| PG-05 | Lane Rate Estimator | M | In progress | Built ahead (Solo 5) | PG-37 | Fleet | M | In progress | After stage 7 (S5 team plan) |
| PG-06 | Help Center | S | In progress | Built ahead (S7 team plan) | PG-38 | Settlements | M | In progress | After stage 7 (S6 team plan) |
| PG-07 | Help Article | S | In progress | Built ahead (S7 team plan) | PG-39 | Driver Trip | XL | In progress | Solo 4 |
| PG-08 | Contact Support | S | In progress | Built ahead (S7 team plan) | PG-40 | Load Details | XL | In progress | Solo 2 |
| PG-09 | Legal | S | In progress | Built ahead (S2 team plan) | PG-41 | Messages | M | In progress | After stage 7 (S7 team plan) |
| PG-10 | Sign In | S | In progress | Solo 1 | PG-42 | Notifications | S | In progress | After stage 7 (S7 team plan) |
| PG-11 | Register | S | In progress | Solo 1 | PG-43 | Documents | M | In progress | After stage 7 (S6 team plan) |
| PG-12 | Forgot Password | S | In progress | Solo 1 | PG-44 | Claims | S | In progress | After stage 7 (S6 team plan) |
| PG-13 | Reset Password | S | In progress | Solo 1 | PG-45 | Claim Detail | M | In progress | After stage 7 (S6 team plan) |
| PG-14 | Verify | S | In progress | Solo 1 | PG-46 | Profile | S | In progress | After stage 7 (S2 team plan) |
| PG-15 | Accept Invitation | S | In progress | Built ahead (S1 team plan) | PG-47 | Settings | M | In progress | After stage 7 (S2, S7 team plan) |
| PG-16 | Shipper Onboarding | M | In progress | After stage 7 (S2 team plan) | PG-48 | Organization and Team | M | Specified | S2, S4 (team plan) |
| PG-17 | Carrier Onboarding | L | In progress | After stage 7 (S2 team plan) | PG-49 | Payment and Payout Methods | M | Specified | S6 (team plan) |
| PG-18 | Shipper Dashboard | M | In progress | After stage 7 (S7 team plan) | PG-50 | Exception Queue | L | In progress | After stage 7 (S8 team plan) |
| PG-19 | Carrier Dashboard | M | In progress | After stage 7 (S7 team plan) | PG-51 | Carrier Vetting Review | M | In progress | After stage 7 (S4 team plan) |
| PG-20 | Driver Home | S | In progress | Solo 4 | PG-52 | Accounts | M | Specified | S8 (team plan) |
| PG-21 | Operations Dashboard | M | In progress | After stage 7 (S8 team plan) | PG-53 | Not Found | S | In progress | Solo 1 |
| PG-22 | Compliance Dashboard | S | In progress | After stage 7 (S4 team plan) | PG-54 | Server Error | S | In progress | Solo 1 |
| PG-23 | Finance Operations Dashboard | M | In progress | After stage 7 (S6, S8 team plan) | PG-55 | Access Denied | S | In progress | Solo 1 |
| PG-24 | Support Console | L | In progress | After stage 7 (S8 team plan) | PG-56 | Bulk Load Import | L | In progress | Built ahead (S4 team plan) |
| PG-25 | Admin Dashboard | M | Specified | S8 (team plan) | PG-57 | Templates and Recurring Loads | M | Specified | S3 (team plan) |
| PG-26 | Shipments | L | In progress | Solo 2 | PG-58 | Approvals | M | In progress | After stage 7 (S4 team plan) |
| PG-27 | Post a Load | XL | In progress | Solo 5 | PG-59 | Reports | L | Specified | S7 (team plan) |
| PG-28 | Compare Bids | M | In progress | After stage 7 (S4 team plan) | PG-60 | Security and SSO | L | Specified | S2 (team plan) |
| PG-29 | Preferred Carriers | M | In progress | After stage 7 (S4 team plan) | PG-61 | Integrations | L | Specified | S7 (team plan) |
| PG-30 | Invoices | M | In progress | After stage 7 (S6 team plan) | PG-62 | Data and Privacy | M | Specified | S6 (team plan) |
| PG-31 | Invoice Detail and Pay | M | In progress | Solo 7 | PG-63 | Audit Log | S | In progress | After stage 7 (S6 team plan) |
| PG-32 | Locations | M | In progress | After stage 7 (S3 team plan) | PG-64 | Review Amendment | M | In progress | After stage 7 (S5 team plan) |
| PG-65 | Dispatch Board | L | In progress | Solo 3 | PG-66 | Quote Desk | M | In progress | After stage 7 (S3 team plan) |

### 9.4 Sections

Each section appears once. Where a group of sections shares one status and stage or sprint, they are listed together.

| Sections | Status | Stage or sprint |
| --- | --- | --- |
| SC-01.1, SC-01.4, SC-10.1, SC-10.2, SC-11.1, SC-11.2, SC-12.1, SC-13.1, SC-14.1, SC-14.2, SC-53.1, SC-54.1, SC-55.1 | In progress | Solo 1 |
| SC-02.1 … SC-02.3, SC-26.1, SC-26.2, SC-40.1 … SC-40.4, SC-40.6 … SC-40.8, SC-40.10, SC-40.15, SH-01, SH-02, SH-03, SH-05, SH-14 | In progress | Solo 2 |
| SC-01.2 | In progress | Solo 5 |
| SC-05.1 … SC-05.4 | In progress | Built ahead (Solo 5; the lane trend was S3 team plan) |
| SC-09.1 | In progress | Built ahead (S2 team plan) |
| SC-15.1, SC-15.2 | In progress | Built ahead (S1 team plan) |
| SC-26.3 | In progress | Built ahead (S5 team plan) |
| SC-56.1 … SC-56.4 | In progress | Built ahead (S4 team plan) |
| SC-37.1, SC-37.2 | In progress | After stage 7 (S5 team plan) |
| SC-18.1 … SC-18.5, SH-08 | In progress | After stage 7 (S7 team plan) |
| SC-19.1 … SC-19.5, SH-07 | In progress | After stage 7 (S7 team plan) |
| SC-27.7, SC-66.1 … SC-66.3 | In progress | After stage 7 (S3 team plan) |
| SC-35.1, SC-35.2 | In progress | After stage 7 (S4–S5 team plan) |
| SC-28.1 … SC-28.4, SC-29.1, SC-29.2 | In progress | After stage 7 (S4 team plan) |
| SC-40.11, SC-41.1, SC-41.2, SH-04 | In progress | After stage 7 (S7 team plan) |
| SC-33.4, SC-36.1, SC-36.2 | In progress | After stage 7 (S4 team plan) |
| SC-58.1 … SC-58.4 | In progress | After stage 7 (S4 team plan) |
| SC-32.1, SC-32.2 | In progress | After stage 7 (S3 team plan) |
| SC-64.1 … SC-64.4 | In progress | After stage 7 (S5 team plan) |
| SC-50.1 … SC-50.4 | In progress | After stage 7 (S8 team plan) |
| SC-31.4, SC-38.4, SC-40.13, SC-44.1, SC-44.2, SC-45.1 … SC-45.4 | In progress | After stage 7 (S6 team plan) |
| SC-42.1, SC-42.2 | In progress | After stage 7 (S7 team plan) |
| SC-46.1, SC-46.2 | In progress | After stage 7 (S2 team plan) |
| SC-16.1 … SC-16.4 | In progress | After stage 7 (S2 team plan) |
| SC-47.1 … SC-47.3 | In progress | After stage 7 (S2, S7 team plan) |
| SC-43.1, SC-43.2 | In progress | After stage 7 (S6 team plan) |
| SC-17.1 … SC-17.6 | In progress | After stage 7 (S2 team plan) |
| SC-21.1 … SC-21.4 | In progress | After stage 7 (S8 team plan) |
| SC-51.1 … SC-51.5, SH-11 | In progress | After stage 7 (S4 team plan) |
| SC-23.1 … SC-23.5 | In progress | After stage 7 (S6, S8 team plan) |
| SC-22.1 … SC-22.3 | In progress | After stage 7 (S4 team plan) |
| SC-24.1 … SC-24.4 | In progress | After stage 7 (S8 team plan) |
| SC-63.1, SC-63.2 | In progress | After stage 7 (S6 team plan) |
| SC-30.1 … SC-30.3 | In progress | After stage 7 (S6 team plan) |
| SC-38.1 … SC-38.3 | In progress | After stage 7 (S6 team plan) |
| SC-06.1 … SC-06.3, SC-07.1 … SC-07.3, SC-08.1, SC-08.2 | In progress | Built ahead (S7 team plan) |
| SC-01.3 | In progress | Solo 1 |
| SC-40.5, SC-65.1 … SC-65.4, SH-15 | In progress | Solo 3 |
| SH-06 | In progress | Solo 3 |
| SC-20.1 … SC-20.3, SC-39.1 … SC-39.3, SC-39.5 … SC-39.7 | In progress | Solo 4 |
| SC-27.1 … SC-27.6, SH-13 | In progress | Solo 5 |
| SC-33.1 … SC-33.3, SC-33.5, SC-34.1 … SC-34.4 | In progress | Solo 6 |
| SC-31.1 … SC-31.3 | In progress | Solo 7 |
| SC-10.3, SC-48.1 … SC-48.3, SC-60.1 … SC-60.5 | Specified | S2 (team plan) |
| SC-57.1 … SC-57.3 | Specified | S3 (team plan) |
| SC-03.1 … SC-03.3, SC-04.1, SC-04.2, SC-40.17, SC-48.4, SH-09 | Specified | S4 (team plan) |
| SC-39.4, SC-40.12, SC-40.16 | Specified | S5 (team plan) |
| SC-40.9, SC-49.1 … SC-49.3, SC-62.1, SC-62.2 | Specified | S6 (team plan) |
| SC-40.14, SC-59.1 … SC-59.3, SC-61.1 … SC-61.3, SH-10, SH-12 | Specified | S7 (team plan) |
| SC-25.1 … SC-25.3, SC-52.1 … SC-52.4 | Specified | S8 (team plan) |

Check: 15 shared + 223 page sections = 238, matching [Phase 5 §13](./phase-5-section-blueprints.md#13-section-inventory).

### 9.5 Interaction Contracts

| Contracts | Status | Stage or sprint |
| --- | --- | --- |
| IC-01, IC-02, IC-03, IC-04, IC-09, IC-11, IC-12, IC-14, IC-19, IC-38, IC-41, IC-44, IC-46, IC-51, IC-52, IC-55, IC-59, IC-60, IC-67 | In progress | Solo 1 |
| IC-05, IC-07, IC-08, IC-10, IC-18, IC-20, IC-21, IC-22, IC-24, IC-25, IC-30, IC-32, IC-56, IC-58 | In progress | Solo 2 |
| IC-23, IC-57 | In progress | Built ahead (S3 team plan) |
| IC-61 | In progress | Built ahead (S4 team plan) |
| IC-65 | In progress | Built ahead (S6 team plan) |
| IC-33 | In progress | After stage 7 (S4 team plan) |
| IC-47, IC-48 | In progress | After stage 7 (S8 team plan) |
| IC-28 | In progress | After stage 7 (S4 team plan) |
| IC-35 | In progress | After stage 7 (S7 team plan) |
| IC-34 | In progress | After stage 7 (S4 team plan) |
| IC-62 | In progress | After stage 7 (S4 team plan) |
| IC-66 | In progress | After stage 7 (S5 team plan) |
| IC-16, IC-36, IC-45, IC-50, IC-53, IC-54 | In progress | Built ahead (S7 team plan) |
| IC-49 | In progress | Built ahead (S8 team plan) |
| IC-06, IC-39, IC-68 | In progress | Solo 3 |
| IC-29, IC-31 | In progress | Solo 4 |
| IC-15, IC-40 | In progress | Solo 5 |
| IC-26, IC-27 | In progress | Solo 6 |
| IC-43 | In progress | Solo 7 |
| IC-13, IC-63 | Specified | S2 (team plan) |
| IC-42 | In progress | After stage 7 (S6 team plan) |
| IC-17, IC-37 | Specified | S7 (team plan) |
| IC-64 | In progress | After stage 7 (S8 team plan) |

In progress contracts build on existing files, all in `components/ui/` unless named otherwise: IC-01 `input.tsx` and `field.tsx`, IC-02 `error-summary.tsx`, IC-03 `board-field.tsx` (reveal) with `use-caps-lock.ts`, IC-04 `code-step.tsx`, IC-05 `combobox.tsx` (the estimator's place fields included), IC-06 `assignment-dialog.tsx`, IC-07 `select.tsx` (single select; multi-select remains), IC-08 `date-field.tsx`, `date-range-field.tsx` and `calendar-panel.tsx` with the 15-minute step, IC-09 `radio-group.tsx` (equipment on both lane forms), IC-10 `check-call.tsx`, IC-11 `button.tsx`, IC-12 `confirm-dialog.tsx` and `reason-dialog.tsx`, IC-14 `announcer-provider.tsx`, IC-15 `post-step-frame.tsx`, IC-16 `tabs.tsx`, IC-18 `slider.tsx` in `load-board-fields.tsx`, IC-19 `search-field.tsx`, IC-20 `shipments-filter-panel.tsx` with `filter-chip.tsx`, IC-21 `pagination.tsx`, IC-22 `data-table.tsx`, IC-23 `table-bulk-bar.tsx` with `use-row-selection.ts`, IC-24 `file-drop.tsx` with `document-upload.tsx`, IC-25 `driver-pod.tsx` with `lib/utils/image-check.ts`, IC-26 `book-signing.tsx`, IC-27 `book-load.tsx`, IC-28 `carrier-bid-form.tsx` with `bid-decision-dialog.tsx`, IC-29 `driver-stop-action.tsx` with `driver-step-sheet.tsx`, IC-30 `freight-map.tsx`, IC-31 `lib/driver/directions.ts` from `driver-stop-card.tsx`, IC-32 `disclosure.tsx`, IC-35 `message-composer.tsx` on `text-area.tsx`, IC-33 `carrier-recommendation.tsx` and `watch-toggle.tsx`, IC-34 `saved-search-alerts.tsx`, IC-36 `switch.tsx`, IC-38 `consent-check.tsx`, IC-39 `assignment-invite.tsx`, IC-40 `post-stop-controls.tsx`, IC-42 `processor-stand-in.tsx` (a stand-in for the processor's hosted fields), IC-43 `invoice-payment.tsx`, IC-41 `dialog.tsx` and `drawer.tsx`, IC-44 `copy-button.tsx` and `share-link.tsx`, IC-45 `trend-chart.tsx` with `trend-table.tsx`, IC-46 `countdown.tsx`, IC-47 the claim and release in `quote-desk.tsx` and `exception-ownership.tsx`, IC-48 hand-off in `exception-ownership.tsx`, IC-49 `use-shortcut.ts` (the quick-find shortcut) and `use-exception-shortcuts.ts` (the PG-50 set), IC-50 `quick-find.tsx`, IC-51 `breadcrumbs.tsx` over `lib/navigation/trails.ts`, IC-52 `skip-link.tsx`, IC-53 `notification-bell.tsx`, IC-54 `session-timeout.tsx`, IC-55 `connectivity-bar.tsx`, IC-56 `toggletip.tsx`, IC-57 `menu.tsx`, IC-58 `document-preview.tsx`, IC-59 `status-label.tsx` and `status-lane.tsx`, IC-60 `section-failure.tsx`, IC-61 `import-intake.tsx` with `import-mapping.tsx`, IC-62 `approval-decision.tsx`, IC-64 `view-as-bar.tsx` with the view-as guard in the mocks (refusals carry the reason; per-control read-only states remain), IC-66 `amendment-comparison.tsx`, IC-65 `shipments-export-dialog.tsx`, IC-68 `dispatch-grid.tsx`, IC-67 `stop-instructions.tsx` (version check on save).

Check: 68 contracts, matching [Phase 6 §13](./phase-6-interaction-contracts.md#13-contract-usage-index).

### 9.6 Deferred register

**2026-10-09 → closed 2026-10-10, payment and payout method entry.** IC-42, PG-49, SC-16.3, SC-17.5, SC-49.1 … SC-49.3 and XS-08 were Deferred because no payments processor was chosen. The maintainer chose Stripe (shippers) and Triumph (carriers) on 2026-10-10, so they are Specified again. The register has no open entries.

Items outside the solo slice are **Specified**, not Deferred: nothing blocks them, and they are queued after §16 stage 7. (Version 1.3.0 had marked them Deferred; 1.3.1 relabelled them because capacity alone is not a blocker.)

An entry requires: the item's ID, the reason, the revisit trigger (date, milestone or dependency) and the maintainer who approved the deferral. Pre-agreed deferral candidates if capacity (§13) falls short are listed there; they remain **Scheduled** until the maintainer approves a deferral.

## 10. Deployment Readiness

- **Environments:** local, preview (per PR), staging (backend staging, identity-provider test tenants, processor sandbox), production. Variables validated by `lib/validations/env.ts` (D-9).
- **Configuration:** CSP and security headers (Phase 7 §19); `images.remotePatterns` for storage; map tile, processor and telemetry keys as environment variables, never committed; flags per environment (Phase 7 §22).
- **Observability:** tracing, error reporting, RUM and SLO alerts live before M3 (Phase 7 §21, NFR-OBS-1 … 4); KPI events from the Phase 7 §27 catalogue verified in staging.
- **SEO:** `sitemap.ts`, `robots.ts`, metadata and structured data per Phase 3 §11 verified in staging.
- **Security:** dependency audit; DAST in CI; third-party penetration test with no open critical or high findings; rate limits verified on anonymous and authentication endpoints (SEC-10).
- **Compliance:** VPAT published (NFR-A11Y-1); privacy notice and sub-processor list published (NFR-PRIV-7); DPA template available (OPS-5); broker MC number displayed (CMP-1).
- **Support readiness:** runbooks for every dependency (OPS-4); support tiers staffed (OPS-1); status page live (OPS-3); help centre articles for every Phase 2 flow.
- **Rollout:** internal test network (Haulr staff as shipper and carrier) from M3; limited pilot with invited shippers and carriers after M4; enterprise pilots after M5 with SSO enforced; progressive expansion by flag (§14).
- **Rollback:** each deployment immutable; previous deployment promotable in under 5 minutes; database-coupled changes coordinated with backend migrations (expand, migrate, contract); flags as kill switches.
- **Launch gate:** §15.

## 11. Definition of Ready and Definition of Done

**Definition of Ready** (a page or section may enter a sprint when):

1. Its Phase 4 blueprint and Phase 5 sections have no open questions, and every thin field has been resolved to the Phase 4 §2 taxonomy.
2. Every contract it cites exists in Phase 6 and is Built, or is scheduled in the same sprint ahead of it.
3. The backend DTOs are published in the contract and a mock handler answers every route the page calls (Phase 7 §11).
4. The visual concept is approved by the owner.
5. Analytics events are in the Phase 7 §27 catalogue and audit actions are agreed with the backend.
6. Acceptance criteria in the Phase 4 implementation notes are testable.

**Definition of Done** (Built → Verified requires all of these):

1. Code merged with CI green (type-check, lint, test, contract check, DAST baseline).
2. Every Phase 4 and Phase 5 state class implemented and tested (LS, E, EM, SU).
3. Every cited contract passes its component tests; axe shows zero serious or critical violations; the screen-reader pass is recorded.
4. E2E tests for the served flows pass, including failure paths.
5. Acceptance criteria pass; analytics and audit events verified in staging.
6. Tenant-isolation and permission tests pass for every new resource.
7. Performance budget met on the page's route.
8. Owner reviewed the rendered page.
9. Help article updated or created.
10. §9 status updated in the same PR.
11. Every endpoint the page calls has a mock handler returning contract-shaped data (host rule).

## 12. Roles and Responsibilities

R = responsible, A = accountable, C = consulted, I = informed.

| Activity | Product | Design | Frontend lead | Backend lead | QA | Security | Compliance / legal | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Phases 1–3 changes | A/R | C | C | C | I | C | C | I |
| Per-page visual concept | C | R | C | — | I | — | — | A |
| Phases 4–6 changes | A | C | R | C | C | C | — | I |
| Phase 7 decisions | C | — | A/R | C | I | C | — | I |
| Sprint scope and §9 status | A | C | R | R | C | — | — | I |
| Library approvals | I | — | R | C | — | C | — | A |
| Security controls (SEC-*) | I | — | R | R | C | A | C | I |
| Compliance obligations (CMP-*) | C | — | C | R | I | C | A | I |
| Verification (Phase 9) | I | C | C | C | A/R | C | C | I |
| Go/no-go | R | C | C | C | C | C | C | A |

## 13. Estimation and Capacity

| Work | Basis | Engineer-days |
| --- | --- | --- |
| Pages (§9.3 sizes: 22 S, 31 M, 10 L, 3 XL) | S 2, M 5, L 10, XL 15 | 344 |
| Shared sections SH-01 … SH-15 | ≈ 3 each | 45 |
| Interaction contracts IC-01 … IC-68 | ≈ 1.5 each | 102 |
| Foundations (guards, taxonomy, observability, flags, env, security headers, providers) | Fixed | 40 |
| Hardening and defect fixing | 15% of the preceding rows | 80 |
| **Total** | | **≈ 611** |

Capacity: 8 engineers × 16 weeks × 5 days × 0.75 focus factor ≈ **480 engineer-days**.

**Result: a shortfall of roughly 130 engineer-days (about 21%).** This is stated so it can be managed, not hidden. Options, in the order recommended:

1. Add one engineer to the enterprise track from S3 (+ ≈ 50 days) and one to the core track from S5 (+ ≈ 30 days).
2. Extend the timeline by one sprint (to 2027-02-19).
3. Only where a candidate is genuinely blocked, defer it with the blocker named (fix before drop). Candidates considered: EDI connections (SC-61.3), recurring schedules (SC-57.3), report schedules (SC-59.3), personal-throughput metrics (SC-21.4), saved report views, and the dispatch board (PG-65 with SC-65.1 … SC-65.4, IC-68 and XF-17; about 13 engineer-days with hardening, and off the quote-to-paid path). The quote desk (PG-66) is not a candidate: without it, custom quote requests in XF-01 have no answer. Deferred items keep their specs and move to §9.6 with a revisit trigger of "M4 + 4 weeks".

Burn-down is reviewed at every milestone; the decision among these options is due at M2. For one engineer the same scope is about 160 weeks (611 ÷ 3.75 engineer-days a week), which is why §16 builds a slice first.

## 14. Release Management

- **Trunk-based development** on `development`; releases promoted to `main` weekly after staging verification; hotfixes branch from `main` and merge back.
- **Feature flags** (Phase 7 §22) ship unfinished capabilities dark. Enterprise capabilities roll out per organisation during pilots.
- **Versioning:** release tags `vYYYY.MM.DD.n`; each release records its design OS version and the §9 status snapshot.
- **Change communication:** release notes for customers by role; enterprise admins are notified 14 days ahead of changes to security, integration or approval behaviour (OPS-5).
- **API and webhook compatibility:** backwards-compatible changes only within a major API version; deprecations announced 6 months ahead (BR-29).

## 15. Go/No-Go and Hypercare

**Go/no-go criteria for M4 (all required):**

1. Every page **Verified** or formally **Deferred** with maintainer approval.
2. Phase 9 blocking items pass, including §15 (business rules and security) and §16 (enterprise).
3. NFR-AV, NFR-PERF and NFR-CAP targets met in staging load tests.
4. No open critical or high security findings; SOC 2 readiness gaps have owners and dates.
5. VPAT published; privacy notice, terms, carrier agreement and sub-processor list published.
6. Runbooks, on-call rota and status page live; support staffed per OPS-1.
7. Rollback rehearsed within the last 7 days.

**Hypercare (4 weeks after launch):**

- Daily triage of errors, SLO burn and support tickets.
- Named on-call engineer per role family (shipper, carrier, driver, internal).
- A weekly review of KPI-01 … KPI-12 against targets with product.
- A freeze on non-critical changes to money and identity flows.
- Exit when there are two consecutive weeks within SLO with no severity-1 incidents.

## 16. Solo Build Order

**This is the active plan.** One engineer builds the end-to-end slice below against the mocked backend (host `.claude/CLAUDE.md`, "The mocked backend"). The order delivers the interface patterns the project brief names for Logistics first (live tracking maps, ETAs and load plans, `docs/economy-coverage-map.md`), then the rest of the quote-to-paid lifecycle. Mock fixtures stand in for loads that were never posted, so tracking and planning do not wait for posting and booking. Everything outside the slice is **Specified** in §9: fully defined and queued after stage 7. Nothing is **Deferred**: the payments decision on 2026-10-10 removed the last blocker (§9.6). Sections 1–15 stay as the staffed plan.

**Capacity.** One engineer at the §13 focus factor gives about 3.75 engineer-days a week. The slice is about 265 engineer-days, including mock handlers and 15% hardening, so about 71 weeks.

| Stage | Delivers | Pages | Flows | ≈ Weeks | Ends ≈ week |
| --- | --- | --- | --- | --- | --- |
| 0 Foundations | Route groups and guards (D-7), `appRoutes`, error taxonomy with `section-state` and `section-boundary`, announcer and session providers, `withAction` and `withHandler` (D-13), `lib/enums/`, `lib/loads/transitions.ts`, security headers | — | — | 8 | 8 |
| 1 Access | Sign in, register, password recovery, email verification and MFA, system pages; the home page finished (session-aware access routing, network proof). Brings forward from stage 0 the pieces these need: the announcer provider (IC-14), the error taxonomy (PG-54) and the route guards (PG-55) | PG-10, PG-11, PG-12, PG-13, PG-14, PG-53, PG-54, PG-55, PG-01 | XS-01 | 11 | 19 |
| 2 Load and live tracking | Load details core, live position and ETA streamed over Server-Sent Events, shipments with their map, public tracking and its link | PG-40, PG-26, PG-02 | XF-07 | 21 | 40 |
| 3 Load plan | The dispatch board and assignment | PG-65 (with SC-40.5) | XF-17, XF-05 | 7 | 47 |
| 4 Driver | Driver home and trip: stop events, POD capture, offline queue | PG-20, PG-39 | XF-06, XF-09 | 7 | 54 |
| 5 Price and post | Lane estimator and posting, with the home page's price entry | PG-05, PG-27 (with SC-01.2) | XS-10, XF-01 | 9 | 63 |
| 6 Find and book | Load board, booking and rate confirmation | PG-33, PG-34 | XF-02 | 6 | 69 |
| 7 Pay | Invoice detail and payment | PG-31 | XF-10 | 2 | 71 |

Each stage's sections and contracts are listed in §9.4 and §9.5. A stage ends when its pages are **Verified** (Phase 9) and the owner has reviewed them rendered.

**Slice limits.** Inside slice pages, these parts wait for their own features. Until then they are not offered at all, rather than shown disabled:

- Bidding and counter-offers (XF-03, lifted on 2026-11-30 when PG-28 shipped) and the preferred-carrier waterfall (XF-04, lifted on 2026-11-30 when PG-29 shipped): SC-27.5 offers the open market with book-now only; SC-33.2 and SC-40.4 offer booking only.
- Watching loads and shipper scores on the load board (IC-33, SH-09). Watching was lifted on 2026-11-30 when PG-36 shipped; shipper scores still wait for SH-09.
- Export and bulk actions in collections (IC-65, IC-23), except on PG-26, where the maintainer approved export jobs and bulk tracking links on 2026-11-06 and they are built.
- Messaging: SC-39.7 offers the call route only until SH-04 ships.
- Custom quotes: SC-27.4 offers no custom-quote route until SC-27.7 and PG-66 ship together (XS-18). Lifted on 2026-11-30, when both shipped.
- SSO (SC-10.3): not offered from PG-10 until it ships.

**Interim behaviour while pages are outside the slice.** These are build-time stand-ins, not spec changes:

- Role roots: shipper roles land on PG-26 and carrier roles on PG-65 until PG-18 and PG-19 ship; drivers land on PG-20 as specified (Phase 3 §4). Until PG-26 and PG-65 exist, `/dashboard` is a signed-in holding page (`app/(workspace)/dashboard/`). Since 2026-11-21 `/dashboard` sends shipper roles to PG-26, carrier dispatchers and admins to PG-65 and drivers to PG-20; internal roles keep the holding page.
- Network statistics (SC-01.3): the three figures come from a stats mock on a contract route, shown with a "Sample figures" label as the home page's other panels are, until the backend's `stats` module reports them.
- Mock fixtures provide approved carriers (PG-16, PG-17, PG-51), fleets (PG-37) and saved payment methods (PG-49); PODs verify on capture until PG-23 ships; positions move along seeded routes.

**After stage 7.** Choose the next stage from the Specified set with the maintainer. Candidates, in order of value to the slice: PG-35 My Loads and PG-37 Fleet; PG-18 and PG-19 dashboards; PG-15 Accept Invitation (built ahead); bidding (XF-03, PG-28); custom quotes (PG-66 with SC-27.7).
