# Phase 7 — Frontend Architecture

`Haulr Design OS` · `Version 1.3.43` · `2026-12-19` · Previous: [Phase 6 — Interaction Contracts](./phase-6-interaction-contracts.md) · Next: [Phase 8 — Implementation Roadmap](./phase-8-implementation-roadmap.md)

How the code is organised to deliver Phases 1–6. This phase names files and folders because its job is code organisation. It says nothing about how anything looks; styling organisation follows the host repo's conventions (`styles/tokens.css`, `styles/globals.css`) and is not specified here.

**The host `.claude/CLAUDE.md` wins.** Every decision below was reconciled against it. Where this phase extends a host convention, the extension and its reason are recorded as a decision (`D-n`).

## Table of Contents

1. [Architectural Decisions](#1-architectural-decisions)
2. [Folder Structure](#2-folder-structure)
3. [Route Structure](#3-route-structure)
4. [Layouts](#4-layouts)
5. [Providers](#5-providers)
6. [Feature Folders](#6-feature-folders)
7. [Contexts and Stores](#7-contexts-and-stores)
8. [Hooks](#8-hooks)
9. [Utilities](#9-utilities)
10. [Constants and Enums](#10-constants-and-enums)
11. [API Organization](#11-api-organization)
12. [Component Organization](#12-component-organization)
13. [Real-time and Offline](#13-real-time-and-offline)
14. [Asset Organization](#14-asset-organization)
15. [Shared Libraries](#15-shared-libraries)
16. [Naming Conventions](#16-naming-conventions)
17. [Code Splitting and Lazy Loading](#17-code-splitting-and-lazy-loading)
18. [Performance Strategy](#18-performance-strategy)
19. [Security](#19-security)
20. [Enforcement](#20-enforcement)
21. [Observability](#21-observability)
22. [Feature Flags and Configuration](#22-feature-flags-and-configuration)
23. [Caching and Revalidation](#23-caching-and-revalidation)
24. [Tenancy and Session Hygiene](#24-tenancy-and-session-hygiene)
25. [Internationalisation Readiness](#25-internationalisation-readiness)
26. [Concurrency](#26-concurrency)
27. [Analytics Event Catalogue](#27-analytics-event-catalogue)
    - [27.1 Event catalogue](#271-event-catalogue)
28. [Error Taxonomy Implementation](#28-error-taxonomy-implementation)

---

## 1. Architectural Decisions

| ID | Decision | Reason | Host rule |
| --- | --- | --- | --- |
| D-1 | Route groups `(public)`, `(workspace)`, `(internal)` organise `app/`; URLs are unchanged | Distinct layouts and guards per audience without URL prefixes (IA-P2, IA-P3); groups are native App Router | "Nesting here is the URL" (groups do not alter URLs) |
| D-2 | Server Actions in `lib/actions/` are for **mutations only**. Reads happen in Server Components, or from the client through GET Route Handlers in `app/api/<resource>/` that relay through `backendFetch`, consumed with the `local` client. Live positions and ETAs stream over Server-Sent Events from a Route Handler, with polling as the fallback | Next.js dispatches Server Actions one at a time per client and documents them for mutations, so reads made through them queue and cannot be cached; live tracking is Haulr's core pattern and should move continuously | Matches the host async row: confirmed by the maintainer on 2026-10-10, and the host rule itself rewritten on 2026-10-12 in every project that carried the old wording |
| D-3 | Help and legal content lives as typed modules in `lib/data/help/` and `lib/data/legal/` until a CMS exists | No new dependency (MDX would add one); content is static seed data | "Seed and sample data lives in `lib/data/`" |
| D-4 | `components/common/` stays flat; domain compositions use a domain prefix in the filename (`load-…`, `bid-…`) instead of subfolders | Host rule: `components/common` is flat | Folder structure table |
| D-5 | Feature-scoped constants and pure domain logic sit in `lib/<feature>/` (for example `lib/loads/constants.ts`); pure helpers without a feature home stay in `lib/utils/` | Host allows `lib/<feature>/constants.ts`; keeps the Phase 2 state machines next to their constants | "Feature-scoped `lib/<feature>/constants.ts`" |
| D-6 | No global store. Server state in TanStack Query; local state in `useState`/`useReducer`/URL; persistence via `useSyncExternalStore` + `localStorage`; the driver offline queue uses IndexedDB behind the same external-store interface | Host requires a stated reason for a global store; none of Phases 4–6 needs one | State management row |
| D-7 | `PROTECTED_ROUTE_PREFIXES` becomes the set of workspace and internal prefixes; role checks for internal prefixes happen in `proxy.ts` from the verified session's role claim | Edge enforcement by prefix (Phase 3 §5) | Uses the existing `proxy.ts` |
| D-8 | Status labels, industry glossary, notification copy and error copy are constants, never inline strings | Single source of truth; future i18n (Phase 1 §16) | Rule 1 and rule 3 |
| D-9 | Environment variables are parsed once at startup by a Zod schema in `lib/validations/env.ts`; the app fails fast on missing or malformed values | Misconfiguration is caught at deploy, not at first use; one typed source for config | Zod for shapes; constants for defaults |
| D-10 | Observability uses the framework-native `instrumentation.ts` with OpenTelemetry, and an error-reporting service wrapped in `lib/utils/report-error.ts`; nothing logs to the console | NFR-OBS-1 … 4; host rule 5 ("logging belongs in services") | Framework-native; wrapper is the service |
| D-11 | Feature flags are read server-side from one typed module `lib/flags.ts` backed by environment or a flag service, and passed to client components as props | Progressive rollout and kill switches for enterprise features without redeploying code paths; no client-side flag fetching | Single source of truth |
| D-12 | Mutations on mutable records send the record `version` (or ETag via `If-Match`); a 412 is mapped to E-PRECONDITION and handled by IC-67 | SSB-8; no last-write-wins in a multi-user enterprise tenant | Contract carries `version` on mutable DTOs |
| D-13 | Every Server Action and Route Handler is wrapped by one higher-order helper, `withAction` or `withHandler` in `lib/utils/`, which applies the session, role check, correlation ID, audit reason pass-through, error-class mapping and timing | One enforcement point for SEC-4, NFR-OBS-1 and Phase 4 §2.2; avoids copy-pasted guards | Extends the `create-user.ts` pattern rather than replacing it |
| D-14 | Sections used by a single public or access page live in a page-domain folder, `components/home/` (PG-01), `components/auth/` (PG-10 … PG-15 and the system pages PG-53 … PG-55), `components/legal/` (PG-09), `components/help/` (PG-06, PG-07), `components/support/` (PG-08), `components/estimator/` (PG-05) and `components/tracking/` (PG-02), with matching `lib/home/`, `lib/auth/`, `lib/team/`, `lib/quotes/`, `lib/tracking/` and `lib/data/home/`, `lib/data/auth/`, `lib/data/quotes/`, `lib/data/tracking/`. Workspace and internal pages keep D-4 | Recorded after the fact (2026-10-09): both folders already exist and hold about 70 single-page files, and `eslint.config.ts` exempts each folder as a unit from `application-register-density` (its cinematic register) | Folder structure table lists only flat `ui`, `common`, `wrappers`, `providers`. Deviation from D-4, confirmed by the maintainer on 2026-10-09 and recorded in the `.claude/CLAUDE.md` folder table |

---

## 2. Folder Structure

Existing starter files are marked `(exists)`. Everything else is to be created. `lib/contract/` is generated and never edited.

```text
app/
  layout.tsx                         (exists) root layout: providers, skip link (IC-52)
  page.tsx                           (exists) PG-01; moves to (public)/page.tsx when route groups land (D-1)
  global-not-found.tsx               (exists) PG-53 for unknown URLs (`experimental.globalNotFound`); segments add `not-found.tsx` for records, and `(public)/not-found.tsx` exists
  global-error.tsx, error.tsx        (exist) PG-54 at the root and app level; `auth/error.tsx`, `(workspace)/dashboard/error.tsx` and `(workspace)/loads/[loadId]/error.tsx` exist
  forbidden.tsx                      (exists) PG-55 (`experimental.authInterrupts`)
  primitives/page.tsx                (exists) dev-only showcase of every `components/ui/` primitive; not found in production
  sitemap.ts, robots.ts              Phase 3 §11
  api/
    session/route.ts                 (exists) sign-in, sign-out, the session window and its idle refresh (IC-54)
    register/route.ts                (exists)
    tracking/[token]/route.ts        (exists) public polled read (PG-02)
    loads/route.ts                   (exists) shipments list with filters, sort and totals (PG-26)
    loads/drafts/[draftId]/route.ts  (exists) the saved Post a Load draft (PG-27)
    loads/counts/route.ts            (exists) status counts (PG-26)
    loads/facets/route.ts            (exists) filter facets: places and carriers (PG-26)
    loads/[loadId]/route.ts          (exists) load record (PG-40)
    loads/[loadId]/amendments/route.ts   (exists) a load's amendments (PG-64, SC-40.16)
    loads/[loadId]/amendments/[amendmentId]/route.ts   (exists) one amendment, re-checked every 30 s (SC-64.1)
    loads/[loadId]/positions/route.ts   (exists) Server-Sent Events position stream (SH-02)
    loads/[loadId]/events/route.ts   (exists) timeline (SH-01)
    loads/[loadId]/documents/route.ts   (exists) document set (SH-03)
    loads/[loadId]/tracking-links/route.ts   (exists) tracking links (SC-40.15)
    loads/[loadId]/cancellation/route.ts   (exists) cancellation terms (SC-40.2)
    loads/[loadId]/bids/route.ts     (exists) bids on a load, polled (PG-28)
    loads/[loadId]/my-bid/route.ts   (exists) the carrier's own bid (PG-33, PG-34)
    loads/[loadId]/tenders/route.ts  (exists) tender progress for a load (SC-28.4)
    preferred-carriers/route.ts      (exists) the preferred roster (PG-29)
    tender-rules/route.ts            (exists) lane tender rules (SC-29.2)
    carriers/search/route.ts         (exists) carrier search for adding to the roster (SC-29.1)
    positions/latest/route.ts        (exists) latest positions for the shipments map (SC-26.2)
    documents/route.ts               (exists) the organisation's document vault with filters (PG-43)
    documents/company/route.ts       (exists) required company documents with versions (SC-43.2)
    documents/[documentId]/download/route.ts   (exists) document download
    documents/[documentId]/preview/route.ts   (exists) short-lived inline preview link (IC-58)
    exports/[exportId]/route.ts      (exists) polled export job status (SC-26.3; later PG-59, PG-62, PG-63)
    exports/[exportId]/download/route.ts   (exists) export file
    search/route.ts                  (exists) quick find (IC-50)
    notifications/route.ts           (exists) notification list with type and unread filters and cursor paging (IC-53, PG-42)
    notifications/unread-count/route.ts   (exists) unread count (IC-53)
    tickets/route.ts                 (exists) support ticket list (PG-08, D-2)
    support/queue/route.ts           (exists) support ticket queue with response targets, polled every 60 s (SC-24.1)
    support/tickets/[reference]/route.ts   (exists) one ticket with its thread and internal notes (SC-24.2)
    support/tickets/[reference]/requester/route.ts   (exists) requester context (SC-24.3)
    support/view-as/route.ts         (exists) the current view-as session (SC-24.4)
    standing/route.ts                (exists) account standing (SH-06)
    invoices/[invoiceId]/route.ts    (exists) invoice detail (PG-31)
    invoices/route.ts                (exists) invoice collection (PG-30)
    invoices/summary/route.ts        (exists) payables position (SC-30.1)
    payment-methods/route.ts         (exists) saved payment methods (SC-31.3; later PG-49)
    profile/route.ts                 (exists) the signed-in user's profile, version-checked (PG-46)
    settings/security/route.ts       (exists) password, two-step state and backup codes (SC-47.1)
    settings/sessions/route.ts       (exists) signed-in devices (SC-47.2)
    settings/notification-preferences/route.ts   (exists) per-event channels and quiet hours (SC-47.3)
    invoice-payments/[paymentId]/remittance/route.ts   (exists) remittance file for a payment (SC-31.3)
    mock-storage/[documentId]/route.ts, mock-storage/exports/[exportId]/route.ts, mock-storage/import-files/[name]/route.ts, mock-storage/imports/[batchId]/route.ts, mock-storage/remittance/[paymentId]/route.ts, mock-storage/avatars/[uploadId]/route.ts   (exist) mocks only: stand-in for presigned storage
    ops/exceptions/route.ts          (exists) exception queue, risk-ordered, polled every 15 s (PG-50)
    ops/exceptions/[exceptionId]/route.ts   (exists) one exception with its context (SC-50.2)
    ops/exception-summary/route.ts   (exists) open exceptions by type and severity (SC-21.1)
    ops/coverage-risk/route.ts       (exists) loads at risk of going uncovered (SC-21.2)
    ops/tracking-health/route.ts     (exists) tracking freshness across active loads (SC-21.3)
    finance/pod-reviews/route.ts     (exists) POD verification queue (SC-23.1)
    finance/payout-failures/route.ts (exists) failed payouts with reasons (SC-23.4)
    threads/route.ts                 (exists) thread collection with unread counts, polled every 60 s (PG-41)
    threads/[threadId]/route.ts      (exists) one thread (SH-04)
    threads/[threadId]/messages/route.ts   (exists) messages, polled every 10 s while open (SH-04)
    loads/[loadId]/thread/route.ts   (exists) a load's thread, created on first open (SC-40.11)
    thread-attachments/[attachmentId]/download/route.ts   (exists) message attachments (SH-04)
    rate-estimate/route.ts           (exists) anonymous, rate-limited estimate (PG-05)
    rate-estimate/trend/route.ts     (exists) anonymous lane trend (PG-05)
    places/route.ts                  (exists) anonymous location suggestions (IC-05, PG-05)
    imports/route.ts                 (exists) import batches: list and create (PG-56)
    imports/template/route.ts        (exists) the import template file (PG-56)
    imports/[batchId]/route.ts       (exists) polled batch status (PG-56)
    imports/[batchId]/rows/route.ts  (exists) rows for review and correction (SC-56.2)
    imports/[batchId]/results/route.ts   (exists) batch results (SC-56.4)
    facilities/route.ts              (exists) organisation facilities (PG-32; matched during import, PG-56)
    facilities/[facilityId]/route.ts (exists) one facility (SC-32.2)
    facilities/geocode/route.ts      (exists) address check (SC-32.2)
    approvals/route.ts               (exists) approval queue, polled every 30 s (PG-58)
    audit-log/route.ts               (exists) audit entries by scope, filters and cursor (SH-11: SC-51.5, PG-63)
    claims/route.ts                  (exists) claim collection with filters (PG-44); filing (PG-45)
    claims/[claimId]/route.ts        (exists) one claim, version-checked (PG-45)
    claims/eligibility/[loadId]/route.ts   (exists) what a load can be claimed for and the window (BR-17, SC-45.1)
    approvals/[requestId]/route.ts   (exists) one request with its evidence (SC-58.2)
    approvals/[requestId]/lane/route.ts   (exists) the lane compared with its 90-day median (SC-58.2)
    approvals/delegations/route.ts   (exists) cover while away (SC-58.4)
    ops/quote-requests/route.ts      (exists) custom quote queue, polled every 30 s (PG-66)
    ops/quote-requests/[requestId]/route.ts   (exists) one request (PG-66)
    ops/quote-requests/[requestId]/evidence/route.ts   (exists) lane evidence: market range and comparable loads (SC-66.2)
    loads/drafts/[draftId]/quote-requests/route.ts   (exists) the shipper's requests for a draft (SC-27.7)
    fleet/plan/route.ts              (exists) polled fleet plan (PG-65)
    fleet/recommendations/route.ts   (exists) suggested loads for open windows (SC-65.4)
    fleet/vehicles/route.ts          (exists) trucks and trailers (PG-37)
    fleet/drivers/route.ts           (exists) drivers, open invitations and the carrier's time zone (PG-37)
    loads/[loadId]/fleet/route.ts    (exists) eligible drivers and trucks for assignment (SH-15)
    load-board/route.ts              (exists) load board search, polled every 30 s (PG-33)
    load-board/watched/route.ts      (exists) watched loads (SC-36.1)
    saved-searches/route.ts          (exists) saved searches and alerts (SC-36.2)
    loads/[loadId]/booking/route.ts  (exists) booking terms and eligibility checks (PG-34)
    driver/trips/route.ts            (exists) the driver's trips (PG-20)
    driver/trips/[loadId]/route.ts   (exists) one trip, assigned driver only (PG-39)
    driver/trips/[loadId]/documents/[documentId]/download/route.ts   (exists) driver-visible trip documents; rate confirmations stay hidden
    driver/trips/[loadId]/documents/[documentId]/preview/route.ts   (exists) preview for the assigned driver (IC-58)
    attention/route.ts               (exists) polled attention queue (SH-07)
    metrics/route.ts                 (exists) performance metrics by period (SH-08)
    organisations/onboarding/route.ts   (exists) setup guide progress (SC-18.4)
    organisations/onboarding/shipper/route.ts   (exists) saved shipper onboarding steps, credit and payment state; `?org=` for view-as (PG-16)
    onboarding/carrier/route.ts      (exists) saved carrier onboarding steps; `?org=` for view-as (PG-17)
    compliance/authority/route.ts    (exists) registry lookup by USDOT and MC (SC-17.2)
    compliance/status/route.ts       (exists) compliance status with reasons (SC-17.6, shared with PG-19)
    compliance/carriers/[carrierId]/vetting/route.ts   (exists) carrier vetting record with evidence, signals and company documents (PG-51)
    compliance/vetting-queue/route.ts   (exists) carriers awaiting review, by SLA (SC-22.1)
    compliance/monitoring-events/route.ts   (exists) authority and insurance changes; acknowledge through a Server Action (SC-22.2)
    settlements/route.ts             (exists) settlement collection (PG-38)
    settlements/[settlementId]/route.ts   (exists) one settlement with its breakdown (PG-38)
    settlements/summary/route.ts     (exists) pay outlook totals (SC-19.4, SC-38.1)
    settlements/quick-pay/quote/route.ts   (exists) quick pay fee, net and arrival before confirming (SC-38.3)
    webhooks/[endpointId]/deliveries/route.ts   polled delivery log (PG-61)
    auth/sso/[...step]/route.ts      SSO start and callback relay (SC-10.3)
  auth/                              (exists) access pages, PG-10 … PG-15
    login/page.tsx                   (exists)
  (public)/  (workspace)/  (internal)/   see §3
components/
  ui/                                (exists, flat) domain-free primitives on React Aria Components (§15), shown on /primitives; listed in §12
  common/                            (exists, flat) shared compositions: access-form fields and panels, section states, the workspace frame and shell, load record sections (load-*.tsx), the shipments list (shipments-*.tsx), freight-map.tsx and the /primitives specimens (primitives-*.tsx); listed in §12
  wrappers/                          (exists, flat) motion-wrapper.tsx, section-boundary.tsx, route-focus.tsx (exist)
  providers/                         (exists, flat) provider.tsx, announcer-provider.tsx, session-provider.tsx, offline-queue-provider.tsx, auth-signal-provider.tsx, assembly-provider.tsx (exist)
  home/  auth/  legal/  help/  support/  estimator/  tracking/   (exist) page-domain sections for PG-01, the access and system pages, PG-09, PG-06 and PG-07, PG-08, PG-05 and PG-02 (D-14)
lib/
  actions/                           (exists) Server Actions, for authenticated mutations only (D-2)
  contract/                          (exists, generated) schemas.ts, routes.ts
  data/                              (exists) seed data, help and legal content (D-3); home/, auth/ (exist, D-14); legal/, help/ and support/ (exist, D-3); quotes/ and tracking/ (exist, D-14); loads/ (exists, load record and shipments copy); notifications.ts and shell.ts (exist, workspace frame copy); primitives/ (exists, showcase samples); system.ts (exists, system page copy); mocks/ (exists) mock fixtures
  mocks/                             (exists) mocked backend: one handler per backend module, router.ts, store.ts (host "The mocked backend")
  enums/                             (exists) enumerations mirrored from the contract; 14 of the 27 in §10
  hooks/                             (exists) use-<resource>.ts
  types/                             (exists) <domain>.ts + index.ts
  utils/                             (exists) pure helpers
  validations/                       (exists) Zod schemas composed over the contract; auth.ts, lane.ts, team.ts, freight.ts, shipments.ts, tracking.ts, help.ts and support.ts (exist), env.ts (exists, D-9), load.ts
  home/  auth/  team/  legal/  help/  support/  quotes/  tracking/   (exist) feature constants and domain logic for PG-01, the access pages and invitations, PG-09, help, support, the estimator and public tracking (D-5, D-14)
  loads/  maps/  driver/  fleet/  load-board/   (exist) load status, transitions, stops, timeline, next actions and shipments logic; map layers, routes and the fleet; the driver trip, route and directions; the dispatch plan grid, time and search; load board search (D-5)
  ui/  errors/  announcer/  security/   (exist) primitive style maps and copy; error classes and copy (§28); announcer timing (IC-14); security headers (§19)
  billing/  ops/                     (exist) invoice view, account standing and payment constants; the quote desk search and rules (D-5)
  compliance/                        feature constants and domain logic (D-5)
  constants.ts                       (exists) app-wide constants
  app-routes.ts                      (exists) `appRoutes`, every internal path (IC-51)
  api-client.ts, api-routes.ts, api-server.ts      (exist) transport
instrumentation.ts                   (exists, with instrumentation-client.ts) OpenTelemetry and error reporting (§21)
proxy.ts                             (exists) edge guard (D-7)
styles/                              (exists) host styling system — not specified here
public/fonts/                        (exists)
tools/eslint/rules/ tools/codemods/ tools/contract/   (exist) enforcement and generation
design-os/generated/                 this design OS
```

---

## 3. Route Structure

Every page from [Phase 3 §3](./phase-3-information-architecture.md#3-sitemap), as files. Each `page.tsx` composes sections and holds page-level state only (host rule; ESLint `page-composes-only`).

```text
app/
  (public)/
    layout.tsx                                   (exists) public layout with session-aware navigation (SC-01.4)
    page.tsx                                     PG-01  / (exists at app/page.tsx until the group lands)
    track/[token]/page.tsx                       PG-02 (exists, with not-found.tsx)
    carriers/[carrierId]/page.tsx                PG-03
    tools/rate-estimator/page.tsx                PG-05 (exists)
    help/page.tsx                                PG-06 (exists)
    help/[slug]/page.tsx                         PG-07 (exists)
    support/page.tsx                             PG-08 (exists)
    legal/[document]/[[...version]]/page.tsx     PG-09 (exists; the optional segment serves superseded editions)
  auth/                                          (exists)
    layout.tsx                                   access layout (exists, with error.tsx)
    login/page.tsx                               PG-10 (exists)
    register/page.tsx                            PG-11 (exists)
    forgot-password/page.tsx                     PG-12 (exists)
    reset-password/page.tsx                      PG-13 (exists)
    verify/page.tsx                              PG-14 (exists)
    invite/[token]/page.tsx                      PG-15 (exists)
  (workspace)/
    layout.tsx                                   (exists) authenticated workspace layout: session, frame and shell
    dashboard/page.tsx                           (exists) role-resolving redirect: shipper roles to PG-26, carrier dispatchers and admins to PG-65, drivers to PG-20; internal roles keep the holding page (Phase 8 §16)
    onboarding/shipper/page.tsx                  PG-16 (exists)
    onboarding/carrier/page.tsx                  PG-17 (exists)
    shipper/layout.tsx                           (exists) shipper role guard
    shipper/page.tsx                             PG-18 (exists)
    shipper/loads/page.tsx                       PG-26 (exists)
    shipper/loads/new/page.tsx                   PG-27 (exists)
    shipper/loads/[loadId]/bids/page.tsx         PG-28 (exists)
    shipper/carriers/page.tsx                    PG-29 (exists)
    shipper/invoices/page.tsx                    PG-30 (exists)
    shipper/invoices/[invoiceId]/page.tsx        PG-31 (exists)
    shipper/locations/page.tsx                   PG-32 (exists)
    shipper/loads/import/page.tsx                PG-56 (exists)
    shipper/templates/page.tsx                   PG-57
    shipper/approvals/page.tsx                   PG-58 (exists)
    shipper/reports/page.tsx                     PG-59
    carrier/layout.tsx                           (exists) carrier role guard
    carrier/page.tsx                             PG-19 (exists)
    carrier/load-board/page.tsx                  PG-33 (exists)
    carrier/load-board/[loadId]/book/page.tsx    PG-34 (exists)
    carrier/loads/page.tsx                       PG-35 (exists)
    carrier/saved/page.tsx                       PG-36 (exists)
    carrier/fleet/page.tsx                       PG-37 (exists)
    carrier/settlements/page.tsx                 PG-38 (exists)
    (fleet)/carrier/plan/page.tsx                PG-65 (exists; the (fleet) group guards it, see §4)
    driver/layout.tsx                            (exists) driver guard and the offline queue provider
    driver/page.tsx                              PG-20 (exists)
    driver/trips/[loadId]/page.tsx               PG-39 (exists)
    loads/[loadId]/page.tsx                      PG-40 (exists, with loading, error and not-found)
    loads/[loadId]/amendments/[amendmentId]/page.tsx   PG-64 (exists)
    messages/page.tsx                            PG-41 (exists)
    notifications/page.tsx                       PG-42 (exists)
    documents/page.tsx                           PG-43 (exists)
    claims/page.tsx                              PG-44 (exists)
    claims/new/page.tsx                          PG-45 (create, exists)
    claims/[claimId]/page.tsx                    PG-45 (exists)
    profile/page.tsx                             PG-46 (exists)
    settings/page.tsx                            PG-47 (exists)
    settings/organization/page.tsx               PG-48
    settings/billing/page.tsx                    PG-49
    settings/security/page.tsx                   PG-60
    settings/integrations/page.tsx               PG-61
    settings/privacy/page.tsx                    PG-62
    settings/audit/page.tsx                      PG-63 (exists)
    shippers/[shipperId]/page.tsx                PG-04
  (internal)/
    layout.tsx                                   (exists) internal-role guard
    ops/page.tsx                                 PG-21 (exists)
    ops/exceptions/page.tsx                      PG-50 (exists)
    ops/quotes/page.tsx                          PG-66 (exists at `(workspace)/ops/quotes`, guarded by `requireRoles(priceQuotes)` rather than the internal layout)
    compliance/page.tsx                          PG-22 (exists)
    compliance/carriers/[carrierId]/page.tsx     PG-51 (exists)
    finance/page.tsx                             PG-23 (exists)
    support-console/page.tsx                     PG-24 (exists)
    admin/page.tsx                               PG-25
    admin/accounts/page.tsx                      PG-52
```

Every data-bearing segment adds `loading.tsx` (SSB-1) and `error.tsx` (SSB-3, PG-54 behaviour). Each group adds `not-found.tsx` (Phase 3 §14). Unknown URLs fall to `app/global-not-found.tsx` (exists).

**Route helpers.** All internal paths are built by `lib/api-routes.ts`-style helpers in the `appRoutes` object in `lib/app-routes.ts` (exists; for example `appRoutes.load(loadId)`), never string literals in components (IC-51).

---

## 4. Layouts

Layouts define structure and guards, not appearance.

| Layout | Responsibilities |
| --- | --- |
| `app/layout.tsx` (exists) | Providers, fonts, skip link (IC-52), live announcer (IC-14), default metadata |
| `(public)/layout.tsx` (exists) | Public metadata defaults; session-aware access routing (SC-01.4) |
| `auth/layout.tsx` (exists) | Redirects signed-in users (already in `proxy.ts`); no workspace data |
| `(workspace)/layout.tsx` (exists) | Server-side session and role read (`requireUser` in `lib/auth/guards.ts`) and the workspace frame (`workspace-frame.tsx`) with quick find (IC-50), notifications count (IC-53), session timeout (IC-54) and connectivity (IC-55), all built; onboarding redirect (Phase 3 §14) and global destinations per role (Phase 3 §4) not yet |
| `shipper/`, `carrier/`, `driver/` layouts (exist) | Role guard → `forbidden()`; role-specific providers (driver offline queue) |
| `(fleet)/layout.tsx` (exists) | Guards PG-65 with the `readFleetPlan` capability: carrier dispatchers and admins see their own plan; `internal.ops` reads any carrier's plan through a carrier picker, without driver hours or the assign, move and availability actions |
| `(internal)/layout.tsx` (exists) | Internal-role guard; shortcut scope (IC-49) |

---

## 5. Providers

All providers live in `components/providers/` (flat), composed by the existing `provider.tsx`.

| Provider | File | Purpose |
| --- | --- | --- |
| Query client | `provider.tsx` (exists) | TanStack Query; adjust defaults: `refetchOnWindowFocus` true for workspace queries that need freshness (per-query override), keep `staleTime` 60 s default |
| Motion config | `provider.tsx` (exists) | `reducedMotion="user"` (G-4) |
| Announcer | `announcer-provider.tsx` (exists) | Single live region and queue for IC-14 |
| Session | `session-provider.tsx` (exists) | Exposes the server-read session (user, role, organisation) to client components; read-only |
| Offline queue | `offline-queue-provider.tsx` (exists) | Driver event and upload queue (D-6, §13); mounted only in `driver/layout.tsx` |
| Auth signal | `auth-signal-provider.tsx` (exists) | Shares the sign-in step state (`AuthSignal` enum: origin, midway, held, pending, arrived) between the PG-10 entry and the access pages' non-interactive scene; mounted by `components/auth/auth-shell.tsx`, never app-wide |
| Assembly | `assembly-provider.tsx` (exists) | Shares a step's start value with the fields inside it (`board-field.tsx` reads it through `useAssembly`); mounted per step by `components/auth/step-frame.tsx`, never app-wide |

No provider holds server data other than through the Query cache.

---

## 6. Feature Folders

The host keeps `components/*` flat and `lib/` layered by kind, so "features" are expressed in two places (D-4, D-5):

1. **`lib/<feature>/`** — feature constants and pure domain logic:

| Folder | Contents |
| --- | --- |
| `lib/loads/` | `constants.ts` (status labels, refresh intervals, quote validity), `transitions.ts` (Phase 2 §5 state machine: `(role, state) → legal actions`), `status.ts` (status words, tones and stages, IC-59), `stops.ts`, `timeline.ts`, `next-actions.ts`, `shipments.ts`, `position-stream.ts`, and `posting.ts` with the `post-*.ts` modules for PG-27 (exist); `bid-transitions.ts` (Phase 2 §6) |
| `lib/tracking/` | `constants.ts` (stale thresholds BR-10, refresh intervals), `lead.ts`, `view.ts`, `route.ts`, `server-read.ts` (exist, PG-02); `eta.ts` (freshness helpers) |
| `lib/maps/` | `basemap.ts`, `layers.ts`, `native-route.ts` (route lines as MapLibre layers), `fleet.ts`, `polyline.ts`, `route.ts`, `constants.ts` (exist, IC-30) |
| `lib/navigation/` | `trails.ts` (one breadcrumb map with page-title labels, by role), `back.ts` (return paths honoured only under their list, through `internalPath`) (exist, IC-51) |
| `lib/documents/` | `constants.ts` (exists, IC-58 preview copy and limits) |
| `lib/driver/` | `constants.ts`, `trip.ts`, `route.ts`, `directions.ts` (exist, PG-20, PG-39, IC-31) |
| `lib/fleet/` | `constants.ts`, `grid.ts`, `time.ts`, `summary.ts`, `plan-search.ts` (exist, PG-65, IC-68) |
| `lib/load-board/` | `constants.ts`, `search.ts`, `server-read.ts` (exist, PG-33, PG-34) |
| `lib/billing/` | `constants.ts` (payment copy, quick pay copy), `invoice-view.ts`, `standing.ts`, `server-read.ts` (exist, PG-31, SH-06); `money.ts` (formatting, never computation of amounts) |
| `lib/compliance/` | `constants.ts` (status labels, reason codes) |
| `lib/ops/` | `constants.ts` (exception types, severities, shortcuts) |

2. **Filename prefixes** in `components/common/` group compositions by domain: `load-timeline.tsx`, `load-position.tsx`, `bid-comparison.tsx`, `invoice-charges.tsx`, `stop-event-action.tsx`.

Note: `SC-40.2` in Phase 5 names `lib/loads/transitions.ts`; that is this file.

---

## 7. Contexts and Stores

- **No global store** (D-6). A future proposal for Zustand must cite a need Phases 4–6 cannot meet with the patterns below.
- **URL state:** filters, sort, cursor, view, step, tab, selected thread/ticket/exception (Phase 3 §10). Parsed and serialised by `lib/utils/query-string.ts` (exists).
- **Local component state:** entry in progress, open disclosures, selection.
- **Reducers:** multi-step flows (SH-13) use `useReducer` with typed actions.
- **Persistence:** drafts and persistent dismissals through `useSyncExternalStore` over `lib/utils/local-storage.ts` (exists). Session-only dismissals (SH-06 non-blocking notices) use the same safe wrapper generalised to accept the storage area (`localStorage` or `sessionStorage`), rather than a second helper. The driver offline queue uses IndexedDB behind the same subscribe/getSnapshot interface.
- **Contexts:** only the providers in §5. No context holds server data.

---

## 8. Hooks

Every hook lives in `lib/hooks/use-<resource>.ts` (host rule), and components consume hooks, never the transport. Each file exports the query and mutation hooks for one resource. Existing hooks are kept.

| File | Hooks exported (as named in Phase 5) | Transport |
| --- | --- | --- |
| `use-login.ts` (exists) | `useLogin` | `local` → `app/api/session` |
| `use-logout.ts` (exists) | `useLogout` | `local` |
| `use-register.ts` (exists) | `useRegister` | `local` → `app/api/register` |
| `use-create-user.ts` (exists) | `useCreateUser` | Server Action |
| `use-debounced-search.ts` (exists) | `useDebouncedSearch` | — |
| `use-request-password-reset.ts`, `use-reset-password.ts`, `use-verify-email.ts`, `use-resend-verification.ts`, `use-mfa-challenge.ts` (exist; one file per hook, recorded 2026-10-09) | `useRequestPasswordReset`, `useResetPassword`, `useVerifyEmail`, `useResendVerification`, `useMfaChallenge` | Server Actions in `lib/actions/` (`request-password-reset.ts`, `reset-password.ts`, `verify-email.ts`, `mfa-challenge.ts`) |
| `use-security.ts` (exists) | `useSecurity`, `useChangePassword`, `useMfa` (enrol, confirm, backup codes, remove), `useSessions` (revoke one, revoke others) (exist); `useVerifiedDomains`, `useSsoConnection`, `useScim`, `useRoleMappings`, `useSessionPolicy` (PG-60) | Route Handlers (`app/api/settings/security`, `settings/sessions`); Server Actions (`change-password.ts`, `start-mfa.ts`, `confirm-mfa.ts`, `regenerate-backup-codes.ts`, `remove-mfa.ts`, `revoke-session.ts`, `revoke-other-sessions.ts`; sensitive changes re-authenticate, IC-13) |
| `use-profile.ts` (exists) | `useProfile`, `useUpdateProfile`, `useChangeEmail` (with resend and cancel), `useReauthenticate`, `useAvatar` (exist) | Route Handlers (`app/api/profile`); Server Actions (`update-profile.ts`, `change-email.ts`, `resend-email-change.ts`, `cancel-email-change.ts`, `reauthenticate.ts`, `request-avatar-upload.ts`, `complete-avatar-upload.ts`, `remove-avatar.ts`) |
| `use-organization.ts` | `useOrganization`, `useCreditApplication`, `useCredit` | Route Handlers (reads); Server Actions (writes) |
| `use-onboarding.ts` (exists) | `useOnboarding` (setup guide), `useShipperOnboarding`, `useOnboardingSteps`, `useMemberInvite`, `usePaymentSetup` | Route Handlers (`app/api/organisations/onboarding`, `organisations/onboarding/shipper`); Server Actions (`shipper-onboarding.ts`: company, billing and team steps, credit application, setup session and payment method attach, invitations) |
| `use-carrier-onboarding.ts` (exists) | `useCarrierOnboarding`, `useCarrierSteps`, `usePayoutSetup`, `useComplianceStatus` (shared with PG-19), `useAuthorityLookup` | Route Handlers (`app/api/onboarding/carrier`, `compliance/authority`, `compliance/status`); Server Actions (`carrier-onboarding.ts`: steps, agreement signature, payout setup behind re-authentication, submission) |
| `use-account-standing.ts` (exists) | `useAccountStanding` | Route Handler (`app/api/standing`), stale after 60 s and refetched on focus (SH-06) |
| `use-members.ts` | `useMembers`, `useInvitations`, `useInvitation` | Route Handlers (reads); Server Actions (writes) |
| `use-accept-invitation.ts`, `use-location-consent.ts` (exist; one file per hook) | `useAcceptInvitation`, `useLocationConsent` | Server Actions (`accept-invitation.ts`, `record-location-consent.ts`); the invitation is read by the page's Server Component (D-2) |
| `use-facilities.ts` (exists) | `useFacilities`, `useFacility`, `useFacilityActions`, `useAddressCheck` | Route Handlers (`app/api/facilities`, its detail, `facilities/geocode`); Server Actions (`facilities.ts`: save version-checked, archive, restore, remove) |
| `use-location-suggestions.ts` (exists) | `useLocationSuggestions` | Route Handler (`app/api/places`, anonymous) |
| `use-loads.ts` (exists) | `useLoads`, `useLoad`, `useLoadCounts`, `useLoadActions`, `useLoadCancellation`, `useStopInstructions` (exist); `useExportLoads` (served today by `useRequestExport`) | Route Handlers (reads: `app/api/loads`, `loads/[loadId]`, `loads/counts`, `loads/[loadId]/cancellation`); Server Actions (writes: `transition-load.ts`, `update-stop-instructions.ts`) |
| `use-post-load.ts` (exists) | `usePostLoad`, `useQuote`, `useSaveDraft`, `useFetchDraft` | Route Handler (`app/api/loads/drafts/[draftId]`); Server Actions (`save-load-draft.ts`, `quote-load-draft.ts`, `post-load.ts`, with one idempotency key per review visit) |
| `use-load-list.ts`, `use-load-facets.ts`, `use-row-load.ts`, `use-shipment-positions.ts` (exist) | `useLoadList`, `useLoadFacets`, `useRowLoad`, `useShipmentPositions` | Route Handlers (reads: the paged shipments list, which also serves PG-35 My Loads with the `needsAssignment`, shipper and driver filters, its facets, one row's load on demand, `app/api/positions/latest` for the map) |
| `use-bulk-tracking.ts`, `use-export-job.ts` (exist) | `useShareTrackingLinks`, `useRequestExport`, `useExportJob`, `useExportDownload` | Server Actions (`share-tracking-links.ts`, `request-export.ts`); Route Handlers for the export job, polled, and its file (`app/api/exports/[exportId]`) |
| `use-load-timeline.ts` (exists) | `useLoadTimeline` | Route Handler (`app/api/loads/[loadId]/events`) |
| `use-load-positions.ts` (exists) | `useLoadPositions`, `useMapPositions`, `useCheckCall` (exist; `positionKeys` shared with `use-tracking-health.ts`) | Server-Sent Events stream from a Route Handler, polling as the fallback; Server Action for check calls (`request-check-call.ts`, IC-10) |
| `use-tracking-health.ts` (exists) | `useTrackingHealth` | Route Handler (`app/api/ops/tracking-health`, every 30 s, paused while hidden) |
| `use-tracking.ts` (exists) | `useTracking`, `useTrackingLinks`, `useShareTrackingLink`, `useSendTrackingLink`, `useRevokeTrackingLink` | Route Handlers (reads: public `app/api/tracking/[token]`, `loads/[loadId]/tracking-links`); Server Actions (writes) |
| `use-rate-estimate.ts`, `use-lane-trend.ts`, `use-save-estimate.ts` (exist; one file per hook) | `useRateEstimate`, `useLaneTrend`, `useSaveEstimate` | Route Handlers (reads, anonymous: `app/api/rate-estimate`, `app/api/rate-estimate/trend`); Server Action for saving (`save-estimate.ts`) |
| `use-quote.ts` | `useSavedEstimates` | Route Handlers (reads); Server Actions (writes) |
| `use-bids.ts` (exists) | `useBids`, `useMyBid`, `useBidActions`, `useCarrierBidActions` (exist) | Route Handlers (`app/api/loads/[loadId]/bids` polled every 20 s, `my-bid`); Server Actions (bid, counter, accept, decline, withdraw) |
| `use-preferred-carriers.ts` (exists) | `usePreferredCarriers`, `usePreferredActions`, `useCarrierSearch` (exist); `useCarrierRelationship` | Route Handlers (`app/api/preferred-carriers`, `carriers/search`); Server Actions (`preferred-carriers.ts`) |
| `use-tenders.ts`, `use-tender-rules.ts` (exist) | `useTenderProgress`, `useTenderActions`, `useTenderRules`, `useTenderRuleActions` (exist; `useTenderProgress` serves Phase 5's `useTenders`) | Route Handlers (`app/api/loads/[loadId]/tenders`, `tender-rules`); Server Actions (`tenders.ts`, `tender-rules.ts`; rule saves are version-checked) |
| `use-load-board.ts` (exists) | `useLoadBoard`, `useLoadBooking`, `useBookLoad` (exist); `useRecommendedLoads` (SC-19.3; the fleet's version exists in `use-fleet-plan.ts`), `useWatchedLoads` | Route Handlers (reads: `app/api/load-board` polled every 30 s, `loads/[loadId]/booking`); Server Action (`book-load.ts`, idempotent by key) |
| `use-saved.ts` (exists) | `useSavedSearches`, `useSavedSearchActions`, `useWatchedLoads`, `useWatchLoad` | Route Handlers (`app/api/saved-searches`, `load-board/watched`); Server Actions (save, update, delete, viewed, watch; limits of 25 saved searches and 200 watched loads) |
| `use-fleet.ts` (exists) | `useFleetVehicles`, `useFleetRoster`, `useSaveVehicle`, `useRetireVehicle`, `useDeactivateDriver`, `useInvitationActions` (exist; the two reads are Phase 5's `useFleet`) | Route Handlers (`app/api/fleet/vehicles`, `fleet/drivers`); Server Actions (`save-vehicle.ts`, `retire-vehicle.ts`, `deactivate-driver.ts`, `resend-invitation.ts`, `revoke-invitation.ts`) |
| `use-assign-load.ts` (exists) | `useAssignLoad`, `useFleetOptions`, `useInviteDriver` | Route Handler (`app/api/loads/[loadId]/fleet`: eligible drivers and trucks); Server Actions (`assign-load.ts`, `invite-driver.ts`) |
| `use-driver-trips.ts`, `use-stop-events.ts`, `use-pod-upload.ts`, `use-driver-document.ts`, `use-queue-replay.ts` (exist) | `useDriverTrips`, `useTrip`, `useTripSaver`, `useStopEvents`, `usePodUpload`, `useDriverDocument`, `useQueueReplay` (exist); `useReportIssue` | Route Handlers (reads: `app/api/driver/trips`, `driver/trips/[loadId]` and its document download); Server Actions (stop events, undo, POD pages and submission) replayed in order from the offline queue |
| `use-position-reporter.ts` (exists) | `usePositionReporter` | Server Action (`report-positions.ts`): driver position samples every 15 s, sent in batches every 30 s and kept while offline; stops when the server refuses (XF-06) |
| `use-documents.ts` (exists) | `useDocuments`, `useDocumentDownload`, `useDocumentUpload` (exist); `useSignAgreement` | Route Handlers (reads); Server Actions (writes, presigned upload) |
| `use-document-preview.ts` (exists) | `useDocumentPreview` | Route Handlers (`app/api/documents/[documentId]/preview` and the driver trip equivalent); an expired link is refreshed once (IC-58) |
| `use-org-documents.ts` (exists) | `useOrgDocuments`, `useCompanyDocuments`, `useCompanyUpload`, `useBulkDownload` | Route Handlers (`app/api/documents`, `documents/company`); Server Actions (`request-company-upload.ts`, `complete-company-upload.ts`, `request-bulk-download.ts`; over 100 documents runs as an export job) |
| `use-accessorials.ts` | `useAccessorials` | Route Handlers (reads); Server Actions (writes) |
| `use-invoice.ts` (exists) | `useInvoice`, `useInvoiceList`, `useInvoiceSummary`, `usePayInvoices`, `useBatchPayInvoices`, `usePaymentMethods`, `useRemittance` (exist; `useInvoiceList` serves Phase 5's `useInvoices`) | Route Handlers (reads: `app/api/invoices`, `invoices/summary`, `invoices/[invoiceId]`, `payment-methods`, the remittance file); Server Actions (`pay-invoice-batch.ts`, `batch-pay-invoices.ts`, one idempotency key per confirmation or batch) |
| `use-invoices.ts` | `useInvoices` (served by `useInvoiceList` in `use-invoice.ts`) | Route Handlers (reads) |
| `use-settlements.ts` (exists) | `useSettlements`, `useSettlement`, `useQuickPayQuote`, `useRequestQuickPay`, `useRequestRemittances` (exist; Phase 5's `useQuickPay` is the quote and request pair) | Route Handlers (`app/api/settlements`, its detail, the quick pay quote); Server Actions (`request-quick-pay.ts`, `request-remittances.ts` through the export job) |
| `use-settlement-summary.ts` (exists) | `useSettlementSummary` | Route Handler (`app/api/settlements/summary`): the SC-19.4 pay outlook |
| `use-recommendation-actions.ts` (exists) | `useRecommendationActions` | Server Actions (`watch-load.ts`, `dismiss-recommendation.ts`): watch and dismiss on SC-19.3 (IC-33) |
| `use-payment-methods.ts` | `usePaymentMethods` (the read exists today in `use-invoice.ts`) | Route Handlers (reads); Server Actions (writes) |
| `use-claims.ts` (exists) | `useClaims`, `useClaim`, `useClaimEligibility`, `useCreateClaim`, `useClaimActions` | Route Handlers (`app/api/claims`, its detail, `claims/eligibility/[loadId]`); Server Actions (`create-claim.ts`, `add-claim-evidence.ts`, `respond-to-claim.ts`, `decide-claim.ts`, `resolve-claim.ts`; version-checked and idempotent) |
| `use-messages.ts` (exists) | `useThreads`, `useThread`, `useLoadThread`, `useMessages`, `useSendMessage`, `useMarkRead`, `useAttachmentUpload`, `useAttachmentDownload` | Route Handlers (threads, messages, the load thread, attachment download; polled every 60 s and 10 s); Server Actions (`send-message.ts` with a nanoid idempotency key, `mark-thread-read.ts`, attachment request and completion) |
| `use-notifications.ts` (exists) | `useNotifications` (cursor paged), `useUnreadCount`, `useMarkRead`, `useMarkSelectedRead`, `useMarkAllRead` (exist) | Route Handlers (`app/api/notifications`, `notifications/unread-count`, polled); Server Actions (`mark-notification-read.ts`, `mark-notifications-read.ts`, `mark-all-notifications-read.ts`) |
| `use-notification-preferences.ts` (exists) | `useNotificationPreferences` | Route Handler (`app/api/settings/notification-preferences`); Server Actions (`update-notification-preference.ts`, `update-quiet-hours.ts`) |
| `use-attention.ts` (exists) | `useAttentionItems` | Route Handler (`app/api/attention`, polled every 60 s and on focus) |
| `use-metrics.ts` (exists) | `useMetrics` (exists); `useScorecard` | Route Handler (`app/api/metrics`); Server Actions (writes) |
| `use-ratings.ts` | `useRateCounterparty` | Server Action |
| `use-profiles.ts` | `useCarrierProfile`, `useShipperProfile` | Route Handlers (reads); Server Actions (writes) |
| `use-exceptions.ts` (exists) | `useExceptions`, `useException`, `usePrefetchException`, `useExceptionActions`, `useExceptionSummary`, `useCoverageRisk`, `useRetender`, `useClaimNext` | Route Handlers (`app/api/ops/exceptions` polled every 15 s, its detail, `ops/exception-summary`, `ops/coverage-risk`); Server Actions (`claim-exception.ts`, `claim-next-exception.ts`, `release-exception.ts`, `hand-off-exception.ts`, `act-on-exception.ts`, `resolve-exception.ts`, `retender-loads.ts` capped at 100 with an idempotency key) |
| `use-compliance.ts` (exists) | `useCarrierVetting`, `useVettingDecision` (refresh, mark reviewed, decide), `useVettingQueue`, `useMonitoringEvents`, `useAcknowledgeMonitoring`, `useAffectedLoads` | Route Handlers (`app/api/compliance/carriers/[carrierId]/vetting`, `compliance/vetting-queue`, `compliance/monitoring-events`, `loads?affectedByCompliance=true` for staff); Server Actions (`compliance.ts`, version-checked); `complianceKeys` shared with `use-carrier-onboarding.ts` |
| `use-finance.ts` (exists) | `usePodQueue`, `useVerifyPod` (optimistic, rolled back on refusal), `usePayoutFailures`, `useRetryPayout` | Route Handlers (`app/api/finance/pod-reviews`, `finance/payout-failures`); Server Actions (`decide-pod.ts`, `retry-payout.ts`, idempotent) |
| `use-tickets.ts`, `use-create-ticket.ts` (exist) | `useTickets`, `useCreateTicket`, `useTicketQueue`, `useTicket`, `useRequesterContext`, `useViewAs` | Route Handlers (`app/api/tickets`, D-2; `support/queue`, `support/tickets/[reference]`, its requester); Server Actions (`create-ticket.ts`; `start-view-as.ts` sets the member-scoped session and keeps the agent's in an httpOnly origin cookie) |
| `use-ticket-actions.ts` (exists) | `useTicketActions` (claim, release, hand off, status, note, link requester), `useClaimNextTicket` | Server Actions (`claim-ticket.ts`, `release-ticket.ts`, `claim-next-ticket.ts`, `hand-off-ticket.ts`, `set-ticket-status.ts`, `add-ticket-note.ts`, `link-requester.ts`) |
| `use-view-as-session.ts` (exists) | `useViewAsState` (every 30 s), `useEndViewAs` | Route Handler (`app/api/support/view-as`); Server Action (`end-view-as.ts`, restoring the origin session) |
| `use-admin.ts` (exists) | `useAuditLog` (exists); `useAccounts`, `usePlatformConfig`, `useUpdateConfig` | Route Handler (`app/api/audit-log`); Server Actions (writes) |
| `use-audit.ts` (exists) | `useOrgAuditLog` (over `useAuditLog`), `useAuditExports`, `useRequestAuditExport` | Route Handler (`app/api/audit-log`, and the export list); Server Action (`request-audit-export.ts`) |
| `use-help-search.ts`, `use-article-feedback.ts` (exist; one file per hook) | `useHelpSearch`, `useArticleFeedback` | Local index; Server Action for feedback (`send-article-feedback.ts`) |
| `use-quick-find.ts` (exists) | `useQuickFind` | Route Handler (`app/api/search`, IC-50) |
| `use-session-timeout.ts` (exists) | `useSessionTimeout` | Route Handler (`app/api/session`: the session window and its idle refresh, IC-54) |
| `use-bulk-import.ts`, `use-import-actions.ts` (exist) | `useImportBatch`, `useImportBatches`, `useImportRows`, `useImportDownload`, `useImportUpload`, `useMapImport`, `useExcludeImportRows`, `useUpdateImportRow`, `usePriceImportBatch`, `useConfirmImportBatch` (exist); `useImportMappings` | Route Handlers (reads: `app/api/imports`, `imports/[batchId]` polled, its rows, results and template, `app/api/facilities`); Server Actions (writes: upload, map, exclude, update, price and confirm) |
| `use-templates.ts` | `useLoadTemplates`, `useRecurrences` | Route Handlers (reads); Server Actions (writes) |
| `use-approvals.ts` (exists) | `useApprovalRequests`, `useApprovalRequest`, `useApprovalLane`, `useDecideApproval`, `useApprovalDelegations`, `useDelegationActions` (exist); `useSpendPolicy` | Route Handlers (`app/api/approvals` polled every 30 s, its request, lane and delegations); Server Actions (`decide-approval.ts`, the single decision for posts, bids and amendments; `delegate-approvals.ts`, `end-delegation.ts`) |
| `use-reports.ts` | `useReport`, `useSavedReports`, `useReportSchedules` | Route Handlers (reads); Server Actions (writes) |
| `use-integrations.ts` | `useApiKeys`, `useWebhooks`, `useWebhookDeliveries`, `useEdiConnections` | Route Handlers (reads, deliveries polled); Server Actions (writes) |
| `use-privacy.ts` | `useExports`, `useRequestExport`, `usePrivacyRequests` | Route Handlers (reads, job status polled); Server Actions (writes) |
| `use-fleet-plan.ts` (exists) | `useFleetPlan`, `useTruckAvailability`, `useRecommendedLoads` (here for SC-65.4) | Route Handlers (reads: `app/api/fleet/plan` polled, `fleet/recommendations`); Server Actions (`set-truck-unavailable.ts`, `end-truck-unavailable.ts`) |
| `use-quote-requests.ts`, `use-quote-desk.ts` (exist) | `useQuoteRequests`, `useQuoteRequestActions` (shipper, SC-27.7); `useQuoteQueue`, `useQuoteRequest`, `useLaneEvidence`, `useQuoteDeskActions` (operations, PG-66) (exist). Phase 5's `useRequestCustomQuote`, `useWithdrawQuoteRequest`, `useClaimQuoteRequest`, `usePriceQuoteRequest` and `useDeclineQuoteRequest` are served by the two action hooks | Route Handlers (`app/api/ops/quote-requests` polled every 30 s, its request and evidence, `loads/drafts/[draftId]/quote-requests`); Server Actions (request, withdraw, claim, release, price, decline) |

**Additions to existing hook files (version 1.1.0):** `use-loads.ts` gains `useAmendments`, `useAmendment` and `useDecideAmendment` (exist; accept, decline and withdraw through `accept-amendment.ts`, `decline-amendment.ts` and `withdraw-amendment.ts`) and `useProposeAmendment` (planned, SC-40.16); the access hooks gain `useSsoDiscovery` (`use-sso-discovery.ts`, following the one-file-per-hook split above); `use-tickets.ts` gains `useViewAs`.

**Existing hooks without transport (version 1.1.1).** These sit in `lib/hooks/` but wrap no resource, so they are not counted in the table above:

| File | Hook | Serves |
| --- | --- | --- |
| `use-sign-in-flow.ts` (exists) | `useSignInFlow` | SC-10.1 identity-first entry (email, then password); wraps `useLogin`, and is where `useSsoDiscovery` will branch (SC-10.3) |
| `use-caps-lock.ts` (exists) | `useCapsLock` | IC-03 password entry: a Caps Lock warning, built before IC-03 specifies one |
| `use-side.ts` (exists) | `useSide` | SC-01.1 shipper/carrier intent, held in the `?side=` URL parameter |
| `use-reduced.ts` (exists) | `useReduced` | Reduced-motion preference for client scenes (G-4) |
| `use-forgot-flow.ts`, `use-reset-flow.ts`, `use-verify-flow.ts`, `use-register-flow.ts`, `use-mfa-flow.ts` (exist) | `useForgotFlow`, `useResetFlow`, `useVerifyFlow`, `useRegisterFlow`, `useMfaFlow` | Step sequencing for SC-12.1, SC-13.1, SC-14.1, SC-11.2 and SC-14.2, each over its resource hook |
| `use-countdown.ts` (exists) | `useCountdown` | IC-46 countdowns (reset link, resend wait) |
| `use-form-problems.ts` (exists) | `useFormProblems` | IC-02 problem list and focus attempts shared by the access forms |
| `use-manifest.ts`, `use-board-noise.ts` (exist) | `useManifest`, `useBoardNoise` | Access-page presentation; no data, no transport |
| `use-active-section.ts` (exists) | `useActiveSection` | PG-09 contents: tracks the section in view (`legal-contents.tsx`) |
| `use-ticket-flow.ts`, `use-ticket-draft.ts` (exist) | `useTicketFlow`, `useTicketDraft` | PG-08 ticket steps over `useCreateTicket`, with the draft kept locally (PP-06) |
| `use-slow.ts` (exists) | `useSlow` | LS-3: reports when a pending request passes the slow threshold |
| `use-estimator.ts` (exists) | `useEstimator` | SC-05.1 entry, validation and submit over `useRateEstimate` and `useLaneTrend`; the submitted lane is written to the URL |
| `use-scene-progress.ts`, `use-truck-readouts.ts`, `use-freight-map.ts` (exist) | `useSceneProgress`, `useTruckReadouts`, `useFreightMap` | PG-01 and access-page scenes; no data, no transport |
| `use-offline-queue.ts`, `use-driver-location.ts` (exist) | `useOfflineQueue`, `useDriverLocation` | The driver's offline queue state (SC-20.3, SC-39.5) and location with consent |
| `use-plan-grid.ts` (exists) | `usePlanGrid` | IC-68 keyboard and pointer moves on the PG-65 grid |
| `use-current-path.ts` (exists) | `useCurrentPath` | The list URL that row, menu and map links carry as `back` (IC-51) |
| `use-post-flow.ts`, `use-app-form.ts`, `use-hydrated.ts`, `use-deadline-alerts.ts` (exist) | `usePostFlow`, `useAppForm`, `useHydrated`, `useDeadlineAlerts` | PG-27 step flow (SH-13, IC-15) on TanStack Form; the hydration gate for the saved draft; quote expiry announcements |
| `use-standing-dismissals.ts` (exists) | `useStandingDismissals` | SH-06 warnings dismissed for the session, cleared on sign-out |
| `use-guide-dismissal.ts` (exists) | `useGuideDismissal` | SC-18.4 setup guide hidden per user |
| `use-conversation.ts` (exists) | `useConversation` | SH-04 optimistic send, retry, offline holding and the per-thread draft over `useMessages` and `useSendMessage` |
| `use-online.ts` (exists) | `useOnline` | Online state for the SH-04 "N messages waiting · Send now" notice |
| `use-invite-flow.ts` (exists) | `useInviteFlow` | SC-15.1 and SC-15.2 steps over `useAcceptInvitation` and `useLocationConsent` |
| `use-load-route.ts`, `use-tracking-route.ts`, `use-map-motion.ts` (exist) | `useLoadRoute`, `useTrackingRoute`, `useMapMotion` | IC-30 route geometry and camera motion for `freight-map.tsx` |
| `use-row-selection.ts`, `use-shipment-selection.ts`, `use-row-steps.ts` (exist) | `useRowSelection`, `useShipmentSelection`, `useRowSteps` | IC-23 selection with ranges and select-all-matching; lazy row next steps on PG-26 |
| `use-connectivity.ts`, `use-page-visible.ts` (exist) | `useConnectivity`, `usePageVisible` | IC-55 connectivity; pausing polls and streams while hidden (§13) |
| `use-shortcut.ts`, `use-recent-searches.ts` (exist) | `useShortcut`, `useApplePlatform`, `useRecentSearches` | IC-49 quick-find shortcut and IC-50 recent searches |
| `use-clock.ts`, `use-now.ts`, `use-wide.ts` (exist) | `useClock`, `useNow`, `useWide` | Ticking time for ages and ETAs; the wide-layout breakpoint |
| `use-exception-desk.ts` (exists) | `useExceptionDesk` | PG-50 desk state: filters and the selected exception in the URL, over `use-exceptions.ts` |
| `use-exception-shortcuts.ts` (exists) | `useExceptionShortcuts` | IC-49 on PG-50: J, K, C, R and ? with an on/off switch |
| `use-claim-draft.ts` (exists) | `useClaimDraft` | SC-45.1 filing draft kept locally per load and subject |
| `use-onboarding-flow.ts` (exists) | `useOnboardingFlow` | PG-16 step state in the URL (`?step=`) and view-as (`?org=`), over `use-onboarding.ts` |
| `use-step-save.ts` (exists) | `useStepSave` | PG-16 per-step save with the E-PRECONDITION conflict (SSB-8) |
| `use-step-flow.ts` (exists) | `useStepFlow` | The step order, URL step and resume logic shared by PG-16 and PG-17 |
| `use-authority-step.ts` (exists) | `useAuthorityStep` | SC-17.2 lookup outcomes (found, not found, registry down with manual entry, already registered, rate limited) |
| `use-carrier-flow.ts` (exists) | `useCarrierFlow` | PG-17 step state over `useStepFlow` and `useCarrierOnboarding` |
| `use-upload-replay.ts` (exists) | `useUploadReplay` | PG-17 offline insurance uploads replayed from the sealed `haulr-onboarding` store on reconnect |
| `use-ops-wall.ts` (exists) | `useOpsWall` | PG-21 shared-screen mode (actions hidden, announcements muted), remembered per browser |
| `use-nav-collapsed.ts` (exists) | `useNavCollapsed` | The navigation rail collapsed to icons, remembered in `localStorage` |
| `use-stored-toggle.ts` (exists) | `useStoredToggle` | A switch remembered per browser: the PG-23 review shortcuts and the PG-21 shared screen |
| `use-billing-step.ts` (exists) | `useBillingStep` | SC-16.3 terms or prepay, credit decision and processor result |
| `use-reauth-gate.ts` (exists) | `useReauthGate` | PG-47: runs a sensitive change after `reauth-dialog.tsx` when the sign-in is older than 10 minutes |

**Naming across phases.** Phases 5 and 6 cite hooks in the kebab form used for files, with parameters (for example `use-account-standing()`). The export is always the camelCase equivalent (`useAccountStanding`), and it lives in the file listed in this table, which may group several related hooks (`useCredit` is exported from `use-organization.ts`).

**Hook rules.**

- Query keys come from one factory per resource (`loadKeys.list(params)`, `loadKeys.detail(id)`), defined in the hook file and exported for invalidation.
- Mutations invalidate by key factory. Optimistic updates only where Phase 5 says so (SH-04, IC-29, IC-33, IC-36).
- Server components prefetch the initial data with the same server-only read the Route Handler relays (D-2) and pass it through TanStack Query's `HydrationBoundary`, so the first render never waits on the client.
- Polling uses `refetchInterval` from feature constants and `refetchIntervalInBackground: false`.

---

## 9. Utilities

Pure, framework-free helpers in `lib/utils/` (existing files kept):

| File | Purpose |
| --- | --- |
| `date-formatter.ts` (exists) | Facility-zone and relative time formatting |
| `date-parser.ts` (exists) | Typed date entry parsing (IC-08) |
| `internal-path.ts` (exists) | Return-path validation |
| `local-storage.ts` (exists) | Safe storage access (try/catch) |
| `query-string.ts` (exists) | URL parameter parsing and serialisation |
| `session.ts` (exists) | Server session read |
| `verify-session-token.ts` (exists) | RS256 verification |
| `reference-id.ts` | `nanoid` custom alphabet for `HL-`, `CLM-`, `TKT-` client-generated references and idempotency keys |
| `currency.ts` (exists) | Currency and per-mile formatting (display only) |
| `units.ts` | Miles, pounds, temperature formatting |
| `action-result.ts` (exists) | Map `ActionResult` failures to user-facing constants |
| `offline-queue.ts` (exists) | IndexedDB-backed queue with external-store interface (§13) |
| `with-action.ts` (exists; every Server Action and all 47 route handlers go through it) | `withAction` and `withHandler` wrappers: session, role, correlation ID, reason pass-through, error-class mapping, timing (D-13) |
| `report-error.ts` (exists, with `scrub.ts`) | Single error-reporting entry point with PII scrubbing (D-10, §21); inert without a DSN |
| `date-value.ts`, `relay-read.ts`, `backend-mutation.ts`, `correlation.ts`, `check-files.ts`, `announcement-queue.ts`, `fill-template.ts`, `format-number.ts`, `geo.ts`, `css-color.ts`, `session-user.ts`, `number.ts`, `plural.ts` (exist) | Calendar values for IC-08; the route handler relay (D-2); the mutation call and correlation ID (D-13); upload checks (IC-24); the announcer queue (IC-14); copy templates; number, place and colour helpers; the session user |

---

## 10. Constants and Enums

- **`lib/constants.ts`** (exists) gains app-wide values (`appRoutes` lives in `lib/app-routes.ts`): `PROTECTED_ROUTE_PREFIXES` (all workspace and internal prefixes), `INTERNAL_ROUTE_PREFIXES`, page size (default 50, maximum 200), upload limits, session warning lead time, error copy per class (`ERROR_COPY` in `lib/errors/constants.ts`, exists; Phase 4 §2.2), the analytics event catalogue (§27), loading and freshness thresholds (Phase 4 §2.1, §2.6), metadata title template.
- **Feature constants** in `lib/<feature>/constants.ts` (§6): status labels, refresh intervals, thresholds (BR-06, BR-08, BR-10, BR-11), glossary definitions (IC-56), notification copy.
- **`lib/enums/`** holds one file per enumeration from Phase 3 §6 (`load-status.ts`, `bid-status.ts`, `equipment-type.ts`, `stop-type.ts`, `accessorial-type.ts`, `document-type.ts`, `exception-type.ts`, `invoice-status.ts`, `settlement-status.ts`, `claim-type.ts`, `claim-status.ts`, `compliance-status.ts`, `notification-event.ts`, `role-key.ts`, `amendment-status.ts`, `approval-status.ts`, `exception-severity.ts`, `api-scope.ts`, `webhook-event.ts`, `export-dataset.ts`, `import-row-outcome.ts`, `audit-action.ts`, `audit-actor-type.ts`, `ticket-status.ts`, `ticket-urgency.ts`, `facility-type.ts`, `quote-request-status.ts`). Each derives from the generated contract enum where one exists, so a backend change breaks type-checking here.
- **Configurable values.** Where the platform configuration (SC-25.2) owns a value, the constant is the fallback and the server value wins.
- **Field and collection limits** live in one `LIMITS` map in `lib/constants.ts`, mirrored by the backend DTO validators so that the contract enforces them (G-7). Confirmed by the maintainer on 2026-10-10. Values already in code: password 8 to 128 (`PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_LENGTH`), reset link 30 minutes (`RESET_LINK_MINUTES`), MFA code 6 digits and backup code 8 characters (`MFA_CODE_LENGTH`, `MFA_BACKUP_CODE_LENGTH`), MFA challenge window 5 minutes (`MFA_CHALLENGE_MINUTES`), session 7 days (`SESSION_MAX_AGE`), automatic retries 3 (`ERROR_RETRY_LIMIT`). The other defaults:

| Limit | Default | Limit | Default |
| --- | --- | --- | --- |
| Single-line text | 200 chars | Password | 8–128 chars |
| Email | 254 chars | Reason (reason-required actions) | 1–1,000 chars |
| Notes, instructions | 500 chars | Handoff note | 2,000 chars |
| Message | 4,000 chars | Rating comment | 1,000 chars |
| Signed name | 200 chars | Search query | 2–200 chars |
| Saved search name | 1–80 chars | Saved searches per user | 25 |
| Watched loads per user | 200 | Bulk selection | 500 records |
| Upload | 20 MB per file, 10 files per selection | Camera capture | 1–10 pages |
| Import file | 5 MB, 500 rows (BR-28) | Invitations per send | 20 |
| Share recipients | 10 | Tender waterfall | 1–10 carriers |
| Load board radius | 10–500 mi, step 5 | Page size | 50 default, 200 maximum |
| Seal number | 30 chars | Pieces | 0–99,999 |

---

## 11. API Organization

| Layer | Location | Rule |
| --- | --- | --- |
| Contract | `lib/contract/` (generated) | Never edited; regenerate with `pnpm contract`; `pnpm contract:check` in the gate |
| Endpoints not in the contract | `lib/api-routes.ts` (exists) | Only for same-origin route handlers (`session`, `register`, new polled reads) |
| Pending contract | `tools/contract/pending-openapi.json` (exists) | Endpoints and DTOs the backend has not built; `pnpm contract` merges them over the backend document; an entry is deleted once the backend publishes it unchanged |
| Browser transport | `lib/api-client.ts` (exists) | `local` gains `get` for same-origin Route Handlers (D-2); `query` remains for unauthenticated backend calls |
| Server transport | `lib/api-server.ts` (exists) | `backendFetch` attaches the session token; `relay` passes responses through |
| Server Actions | `lib/actions/<verb>-<noun>.ts` | One action per file, following `create-user.ts`: parse input with the contract schema, call `backendFetch(routes.x())`, parse the envelope, return `ActionResult<T>` |
| Route Handlers | `app/api/<resource>/route.ts` | Authenticated reads, polled or not, and Server-Sent Events streams for live positions and ETAs (D-2); verify session, `backendFetch`, `relay` |
| Hooks | `lib/hooks/use-<resource>.ts` | Wrap actions or `local` calls in TanStack Query |
| Mocks | `lib/mocks/` (exists), fixtures in `lib/data/mocks/` | One handler per backend module, registered in `router.ts` under its contract route; answers at the `backendFetch` and `apiClient` seams while `NEXT_PUBLIC_API_MOCKS` is not `off`; responses use the backend envelopes with simulated latency; scenario accounts trigger error states |

**Backend dependency.** Every Haulr resource above eventually needs a NestJS module in the backend with `@ApiEnvelope(Dto)` annotations so its response types reach the contract. The backend is not built during the solo build: until it is, the resource's endpoints and DTOs are specified in `tools/contract/pending-openapi.json`, which `pnpm contract` merges with the backend document, so handlers still register under contract routes, never hand-typed paths. The whole call path is built for real and answered by a mock handler in `lib/mocks/` with contract-shaped fixtures in `lib/data/mocks/` (host `.claude/CLAUDE.md`, "The mocked backend"); switching mocks off is the only change when the backend arrives, and each pending entry is deleted once the backend publishes the same shape (`pnpm contract` fails until it is). A feature is not done until its endpoint has a mock handler returning contract-shaped data (host rule).

**Error mapping.** `ActionResult` failures map to constants by status: 400 → field errors (IC-02), 401 → sign-in redirect, 403/404 → not found (Phase 3 §5.2), 409 → state conflict (IC-27, SC-40.2), 422 → validation, 429 → rate limit, 5xx → retry (IC-60).

---

## 12. Component Organization

| Folder | What goes there | Examples (names only; appearance decided at build) |
| --- | --- | --- |
| `components/ui/` | Domain-free primitives implementing Phase 6 contracts, built on React Aria Components (§15) and styled with the host tokens; every one is shown on the dev-only `/primitives` page | `button.tsx`, `button-link.tsx`, `icon-button.tsx` (IC-11), `input.tsx`, `field.tsx`, `field-label.tsx`, `field-error.tsx` (IC-01), `combobox.tsx` (IC-05), `select.tsx` (IC-07, single select), `date-field.tsx`, `date-range-field.tsx`, `calendar-panel.tsx` (IC-08), `radio-group.tsx` (IC-09), `dialog.tsx`, `drawer.tsx` (IC-41), `confirm-dialog.tsx` (IC-12), `tabs.tsx` (IC-16), `search-field.tsx` (IC-19), `slider.tsx` (IC-18), `filter-chip.tsx` (IC-20), `pagination.tsx` (IC-21), `data-table.tsx` with `table-*.tsx` (IC-22, IC-23; a native table with its own selection, bulk bar, row menu and phone cards), `file-drop.tsx`, `file-row.tsx` (IC-24), `disclosure.tsx` (IC-32), `switch.tsx` (IC-36), `copy-button.tsx` (IC-44), `text-area.tsx` (IC-35 composer), `countdown.tsx` (IC-46), `toggletip.tsx` (IC-56), `menu.tsx`, `menu-item.tsx` (IC-57), `status-label.tsx`, `status-lane.tsx` (IC-59), and `panel.tsx`, `popover.tsx`, `tooltip.tsx`, `segmented-control.tsx`, `skeleton.tsx`, `kbd.tsx`, `count-badge.tsx` (all exist) |
| `components/common/` | Shared compositions implementing shared sections (SH-) and repeated page sections | `shipments-table.tsx` over `data-table.tsx` (exists, SH-05; the generic `record-collection.tsx` when a second collection needs it), `load-timeline.tsx` (exists, SH-01), `load-position.tsx` (exists, SH-02), `load-documents.tsx` (exists, SH-03), `money-breakdown.tsx` (exists, SH-14), the other `load-*.tsx` sections of PG-40 (exist), `shipments-*.tsx` and `shipment-*.tsx` (exist, PG-26), `import-*.tsx` (exist, PG-56: intake, mapping with the column dictionary, row review and editor, pricing, progress, results and history), `freight-map.tsx` (exists, IC-30), `check-call.tsx` (exists, IC-10), `reason-dialog.tsx` (exists, IC-12 with a reason), `share-link.tsx` and `share-send-form.tsx` (exist, IC-44), `stop-instructions.tsx` (exists, IC-67), `shipper-*.tsx` (exist, PG-18; `shipper-onboarding.tsx` is PG-16), `carrier-onboarding.tsx` and `carrier-authority-*.tsx`, `carrier-agreement-sign.tsx`, `carrier-payout-step.tsx` (exist, PG-17; company documents reuse `company-document*.tsx`, the agreement IC-26), `onboarding-*.tsx` (exist, PG-16, the step frame shared with PG-17: step frame, company, billing and credit, payment, team and invites, contacts, notices, conflict, done) with `processor-fields.tsx` and `processor-stand-in.tsx` (exist, IC-42 behind the `lib/billing/processor.ts` seam), `facilities-board.tsx` and `facility-*.tsx` (exist, PG-32; the editor drawer with hours, rules, contacts and the pin picker on `freight-map.tsx`), `approval-*.tsx` and `approvals-board.tsx` (exist, PG-58; IC-62 in `approval-decision.tsx`), `amendment-*.tsx` (exist, PG-64; IC-66 in `amendment-comparison.tsx`, IC-26 signing in `amendment-accept.tsx`) with `load-amendment.tsx` (exists, the open-amendment banner on PG-40), `claims-*.tsx` and `claim-*.tsx` (exist, PG-44 and PG-45: collection, filing with the load picker and evidence, exchange, finance decision, resolution, history; `claim-item-link.tsx` for SC-31.4 and SC-38.4) with `load-claims.tsx` (exists, SC-40.13), `profile-*.tsx` (exist, PG-46: details, photo, email change and the IC-67 conflict dialog) with `reauth-dialog.tsx` (exists, re-authentication by password or MFA code, shared with PG-47), `document-vault*.tsx` and `document-bulk-dialog.tsx` (exist, PG-43: the vault with filters and bulk download), `company-document*.tsx` (exist, SC-43.2: status, versions and upload, reused by PG-17), `settings-*.tsx` (exist, PG-47: password, two-step enrolment and backup codes, sessions, notification preferences and quiet hours), `compliance-*.tsx` and `monitoring-event.tsx` (exist, PG-22: queue, monitoring, affected loads), `carrier-vetting.tsx` and `vetting-*.tsx` (exist, PG-51: header, authority and safety, documents, identity and fraud signals, decision, history), `finance-dashboard.tsx`, `finance-disputes.tsx`, `pod-review-*.tsx`, `pod-reject-dialog.tsx` and `payout-*.tsx` (exist, PG-23), `live-section.tsx` (exists, the refresh, stale and retry frame shared by PG-21 and PG-23), `audit-*.tsx` (exist, PG-63 and SH-11: board, filters, entries, workspace, export), `support-console.tsx`, `ticket-*.tsx`, `requester-*.tsx` and `view-as-dialog.tsx` (exist, PG-24: queue, workspace, hand-off and notes, requester context) with `view-as-bar.tsx` (exists, IC-64 banner in the workspace frame), `ops-*.tsx` (exist, PG-21: exception volume, coverage risk with the re-tender dialog, tracking health, live state), `exception-*.tsx` (exist, PG-50: queue, context, resolution, load actions, contacts, trace; IC-48 hand-off in `exception-ownership.tsx`), `saved-*.tsx`, `watched-*.tsx` and `watch-toggle.tsx` (exist, PG-36, IC-33, IC-34), `conversation.tsx` with `conversation-log.tsx`, `message-*.tsx` and `load-conversation.tsx` (exist, SH-04 on PG-41, SC-40.11 and SC-39.7), `thread-list*.tsx` and `messages-board.tsx` (exist, PG-41), `compare-bids.tsx` with `bid-*.tsx` (exist, PG-28), `preferred-*.tsx` and `tender-*.tsx` (exist, PG-29 and SC-28.4; `tender-response.tsx` on the carrier queue), `post-tender-choice.tsx` (exists, SC-27.5), `carrier-bid*.tsx` (exist, IC-28 bid entry on PG-33 and PG-34), `invoices-*.tsx` and `payables-position.tsx` (exist, PG-30), `settlements-*.tsx`, `settlement-*.tsx` and `quick-pay-dialog.tsx` (exist, PG-38), `quote-*.tsx` (exist, PG-66; IC-47 claim in `quote-desk.tsx`), `custom-quote-status.tsx` and `quote-request-panel.tsx` (exist, SC-27.7), `carrier-*.tsx` (exist, PG-19), `carrier-loads-*.tsx` and `carrier-load-columns.tsx` (exist, PG-35 on the shared data table), `attention-queue.tsx` with `attention-item.tsx` and `attention-due.tsx` (exist, SH-07, shared by PG-18 and PG-19), `metrics-panel.tsx` (exists, SH-08), `post-*.tsx` (exist, PG-27 and SH-13; IC-15 in `post-step-frame.tsx`, IC-40 in `post-stop-controls.tsx`), `load-board*.tsx` (exist, PG-33), `book-*.tsx` (exist, PG-34; IC-26 in `book-signing.tsx`, IC-27 in `book-load.tsx`), `location-field.tsx` (exists, IC-05 place entry shared by the estimator and the load board), `lane-line.tsx` (exists), `account-standing-notice.tsx` with `standing-blocker.tsx` (exist, SH-06), `invoice-*.tsx` (exist, PG-31; IC-43 in `invoice-payment.tsx`), `load-assignment.tsx` (exists, SC-40.5), `assignment-dialog.tsx` with `assignment-*.tsx` (exist, SH-15, IC-06, IC-39 inline driver invite), `dispatch-*.tsx` (exist, PG-65, IC-68 grid), `truck-*.tsx` (exist, SC-65.4 availability), `fleet-*.tsx` (exist, PG-37: vehicles with the editor drawer, drivers, invitations, removal), `driver-*.tsx` (exist, PG-20 and PG-39, IC-25, IC-29, IC-31), `lane-rule.tsx` (exists, shared with the landing page), `workspace-frame.tsx`, `workspace-account.tsx`, `workspace-page.tsx` and `workspace-heading.tsx` (exist, the workspace frame), `workspace-nav.tsx` with `workspace-nav-rail.tsx` and `workspace-nav-drawer.tsx` (exist, the role-based primary navigation from `lib/navigation/primary.ts` and `resolve.ts`), `quick-find.tsx` (exists, IC-50), `notification-bell.tsx` and `notification-list.tsx` (exist, IC-53) with `notification-item.tsx`, `notifications-feed.tsx` and `notifications-toolbar.tsx` (exist, PG-42), `session-timeout.tsx` (exists, IC-54), `connectivity-bar.tsx` (exists, IC-55), `skip-link.tsx` (exists, IC-52), `breadcrumbs.tsx` (exists, IC-51), `document-preview.tsx` with `document-preview-body.tsx` (exist, IC-58), `section-state.tsx` and `section-failure.tsx` (exist, SSB-1 … SSB-3, IC-60), `status-toast.tsx` (exists), `login-form.tsx` (exists, SC-10.1), `error-summary.tsx` (exists, IC-02), `board-field.tsx` (exists, IC-03 reveal), `root-document.tsx` (exists), `public-page.tsx` (exists, the public page frame), `primitives-*.tsx` (exist, the `/primitives` specimens); planned: `scorecard.tsx` (SH-09), `step-flow.tsx` (SH-13) |
| `components/home/`, `components/auth/`, `components/legal/`, `components/help/`, `components/support/`, `components/estimator/`, `components/tracking/` | Sections used by one public, access, system or legal page (D-14) | `fork-section.tsx` (exists, SC-01.1), `lane-form.tsx` (exists, SC-01.2), `email-step.tsx` and `password-step.tsx` (exist, SC-10.1), `auth-links.tsx` (exists, SC-10.2), `forgot-form.tsx` (exists, SC-12.1), `reset-form.tsx` (exists, SC-13.1), `verify-email.tsx` (exists, SC-14.1), `code-challenge.tsx` and `code-step.tsx` (exist, SC-14.2, IC-04), `expired-panel.tsx` (exists, SC-13.1 expired link), `side-picker.tsx` (exists, SC-11.1), `consent-check.tsx` (exists, IC-38), `link-countdown.tsx` (exists, IC-46), `system-page.tsx` (exists, PG-53, PG-55), `server-error.tsx` (exists, PG-54), `signed-in.tsx` (exists, interim dashboard); in `components/legal/`: `legal-document.tsx`, `legal-history.tsx`, `legal-contents.tsx`, `sub-processors.tsx` and `print-button.tsx` (exist, SC-09.1, NFR-PRIV-7); in `components/help/` and `components/support/`: `help-center.tsx`, `help-article.tsx`, `support-desk.tsx` and `ticket-form.tsx` with their parts (exist, PG-06 … PG-08); in `components/estimator/`: `rate-estimator.tsx` (exists, composes PG-05), `lane-query-form.tsx` (exists, SC-05.1; IC-05 through `components/common/location-field.tsx`, IC-08), `estimate-panel.tsx`, `estimate-figures.tsx`, `rate-range.tsx` and `estimate-notice.tsx` (exist, SC-05.2), `trend-panel.tsx`, `trend-chart.tsx` and `trend-table.tsx` (exist, SC-05.3, IC-45), `estimate-actions.tsx` (exists, SC-05.4), `estimate-lane.tsx` (exists, SC-05.2); for PG-15 in `components/auth/`: `invite-view.tsx`, `invite-panel.tsx`, `invite-join-step.tsx`, `invite-notice.tsx` and `switch-account.tsx` (exist, SC-15.1), `location-consent-step.tsx` (exists, SC-15.2); in `components/tracking/`: `tracking-view.tsx` (exists, composes PG-02), `tracking-position.tsx`, `tracking-arrival.tsx` and `tracking-map.tsx` (exist, SC-02.1), `tracking-stops.tsx` (exists, SC-02.2), `tracking-link.tsx`, `tracking-ended.tsx` and `tracking-wait.tsx` (exist, SC-02.3) |
| `components/wrappers/` | Behavioural wrappers | `motion-wrapper.tsx` (exists), `section-boundary.tsx` (exists, error + suspense per section, SSB-1/3), `route-focus.tsx` (exists, moves focus to the page heading after a route change, IC-51), `role-gate.tsx` (render by capability, never security) |
| `components/providers/` | Providers (§5) | `provider.tsx`, `announcer-provider.tsx`, `session-provider.tsx`, `offline-queue-provider.tsx`, `auth-signal-provider.tsx`, `assembly-provider.tsx` (exist) |

**Rules.** One component per file, kebab-case matching the export (host). A section used on two pages is promoted from the page to `components/common/` (host). Page-only sections also live in `components/common/` with a page-domain prefix, because pages may not define components (host rule, ESLint `page-composes-only`); the exception is the page-domain folders of D-14. Any file over ~150 lines is split.

---

## 13. Real-time and Offline

**Transport choice for live data.** Live positions and ETAs (SH-02 on PG-40, the PG-26 map and PG-02) stream over Server-Sent Events from a Route Handler (native `ReadableStream`, no dependency) from stage 2; the mock layer streams positions along seeded routes. Everything else polls through TanStack Query `refetchInterval` via Route Handlers (D-2), and positions fall back to polling when the stream drops. Intervals come from constants:

| Data | Interval | Pause when hidden |
| --- | --- | --- |
| Load positions (PG-40, PG-26 map) | 60 s | Yes |
| Public tracking (PG-02) | 120 s | Yes |
| Bids (PG-28) | 20 s | Yes |
| Load board results (PG-33) | 30 s | Yes |
| Exception queue (PG-50) | 15 s | Yes |
| Messages (open thread) | 10 s | Yes |
| Message thread index (PG-41) | 60 s | Yes |
| Notifications count | 60 s | Yes |
| Approval queue (PG-58), open amendment (PG-40) | 30 s | Yes |
| Quote requests (PG-66), open custom quote request (SC-27.7) | 30 s | Yes |
| Fleet plan (PG-65) | 60 s and on focus | Yes |
| Import batch status (PG-56) | 5 s while processing | No (job continues server-side; status re-read on return) |
| Export job status (PG-59, PG-62, PG-63) | 10 s while running | Yes |
| Webhook delivery log (PG-61) | 60 s | Yes |
| Operations dashboard counts (PG-21) | 30 s | Yes (a DV-WALL screen left in view is never hidden, so it keeps refreshing) |
| Support ticket queue (PG-24) | 60 s | Yes |
| Attention queue (SH-07, dashboards) | 60 s and on focus | Yes |
| Recommended loads (SC-19.3) | 5 min | Yes |

Messages and exceptions move to the same Server-Sent Events pattern once the backend exposes a stream. Hooks keep the same signature either way.

**Offline (driver, PP-06).**

- The driver trip (`useTrip`) is persisted to IndexedDB after each successful fetch and served from there when offline (exists, with its road route so the map works offline).
- Stop events, issue reports and POD uploads are appended to the offline queue (`lib/utils/offline-queue.ts`, exists; payloads and the trip cache are encrypted with a per-driver non-extractable AES-GCM key) with a `nanoid` ID and device time, then replayed in order on reconnect. The server de-duplicates by ID.
- Service worker caching of the driver routes is a Sprint 7 item (Phase 8), implemented with the platform Service Worker API; no library without approval.

---

## 14. Asset Organization

- `public/fonts/` (exists): fonts via `public/fonts/font.ts` (exists).
- `public/` holds only static files that must be served by path (favicon, manifest, OG fallback image).
- User-generated content (documents, avatars, POD images) never lives in the repo; it is served from backend storage through signed URLs and rendered with the Next.js `Image` component (configured `remotePatterns`).
- Icons come from the installed Carbon icon set (`@carbon/icons-react`), the single icon set.
- Static geodata is seed data, not an asset: road and lane geometry for PG-01 lives in `lib/data/home/` (`roads.json`, `lane.json`) and US boundaries come from the installed `us-atlas` package, decoded with `topojson-client`.

---

## 15. Shared Libraries

Per the master prompt's Library Selection Policy: reuse first, otherwise recommend and wait for approval. **Nothing in the "Proposed" rows is installed.** Installation needs maintainer approval, then `pnpm add`.

| Need | Status | Library | Reason |
| --- | --- | --- | --- |
| Server state | Reuse | `@tanstack/react-query` (installed) | Host standard |
| Schemas and types | Reuse | `zod` (installed) + generated contract | Host standard |
| HTTP | Reuse | `axios` (installed) via `lib/api-client.ts` | Host standard |
| Animation | Reuse | `motion` (installed) | Host standard; `MotionConfig reducedMotion="user"` |
| Icons | Reuse | `@carbon/icons-react` (installed) | Single icon set |
| Dates | Reuse | `date-fns` (installed); time zones via `Intl` or `@date-fns/tz` (proposed if `Intl` proves insufficient) | Facility-local times (IC-08) |
| IDs | Reuse | `nanoid` (installed) | Host rule |
| Session | Reuse | `jose` (installed) | Existing verification |
| Unit tests | Reuse | `vitest` (installed), `fast-check` (installed) | Host standard |
| Forms | **Installed** (2026-11-21) | `@tanstack/react-form` with Zod through Standard Schema, set up once in `use-app-form.ts` | Type-safe field arrays with no casts (the no-unchecked-cast rule), per-step validation for multi-step forms, and the TanStack family already used for server state. PG-27 is the first form on it; new forms use it, and the access forms' native pattern moves over when next changed |
| Maps | Reuse | `@deck.gl/core`, `@deck.gl/layers`, `@deck.gl/geo-layers` (installed; PG-01 freight map), with `topojson-client` and `us-atlas` (installed) for static geometry | Reuse first: the repo already renders maps with deck.gl, so IC-30 builds on it rather than a second drawing library. On the street maps deck.gl draws stops, trucks and the fleet as a non-interleaved overlay above MapLibre |
| Map base layer | **Installed** (2026-10-12) | `maplibre-gl` 6 with `@protomaps/basemaps` (hosted Protomaps key in `NEXT_PUBLIC_PROTOMAPS_KEY`, never committed) and `@deck.gl/mapbox` | Street-level tracking (PG-02, PG-26, PG-40) needs roads and labels; MapLibre is open with no per-load fees. **Changed 2026-11-06:** route lines are native MapLibre line layers under the labels (`lib/maps/native-route.ts`: glow, lane, travelled line and pulse through `line-gradient`), because deck.gl 9.4's interleaved mode reads a MapLibre internal that version 6 moved, and crashes; deck.gl stays non-interleaved |
| Truck routing and ETAs | **Approved** for the backend (2026-10-10) | HERE Routing API, truck profile | Deepest truck rules (weight per axle group for US bridge limits, hazmat, height); drives ETAs, reachability and empty miles (SH-02, SC-65.2, SC-65.4); the frontend only renders its results |
| Charts | **Approved** (2026-10-10), not yet installed | `@visx/*` packages as needed (scales, shapes, axes) | Bespoke styling to the landing page's standard with accessible SVG and the IC-45 data equivalents. The first chart, PG-05's lane trend (SC-05.3), was built in native SVG with its table equivalent and keyboard exploration, without visx |
| Spreadsheet import | **Installed** (2026-11-19) | `read-excel-file` | Parses uploaded spreadsheets inside the mock import handler (`lib/mocks/import-parse.ts`), standing in for the backend's parser (IC-61, BR-28); it loads only with mocks on |
| Component tests | **Approved** (2026-10-10), not yet installed | Vitest Browser Mode: `@vitest/browser-playwright`, `vitest-browser-react` | Runs every IC- contract's focus, keyboard and ARIA behaviour in a real browser, which jsdom cannot reproduce; stable since Vitest 4 |
| End-to-end | **Approved** (2026-10-10), not yet installed | `@playwright/test` | The recommended E2E runner for Next.js; multi-browser (Phase 9 cross-browser); Phase 9's blocking flow checks need it |
| Accessibility tests | **Approved** (2026-10-10), not yet installed | `@axe-core/playwright` | Automated WCAG checks within E2E; Phase 9's blocking accessibility checks need it |
| Shipper payments | **Approved** (2026-10-10), not yet installed | Stripe: `@stripe/react-stripe-js`, `@stripe/stripe-js` (hosted Payment Element) | Hosted entry keeps Haulr in PCI SAQ-A (CMP-5); bank debit and card for shippers (A6) |
| Carrier payments | **Approved** for the backend (2026-10-10) | Triumph payments network | Standard pay, QuickPay (BR-15) and payment to a carrier's factoring company; fraud checks across brokers. Carrier payout details are captured through Triumph's broker integration, chosen with the backend (A6) |
| Observability | **Installed** (2026-11-21); needed before a public deployment | `@vercel/otel` and `@opentelemetry/api` via `instrumentation.ts`; `@sentry/nextjs`, which initialises only when `SENTRY_DSN` or `NEXT_PUBLIC_SENTRY_DSN` is set | Framework-native tracing and the most widely used Next.js error reporter (D-10) |
| Product analytics | **Approved** (2026-10-10) after the privacy review, not yet installed | PostHog (`posthog-js`, `posthog-node`), self-hostable | Funnels for the KPIs, session replay with masking, and the §27 catalogue; its feature flags back `lib/flags.ts` (D-11). NFR-PRIV-3 constrains properties |
| Feature flags | **Approved** (2026-10-10); `lib/flags.ts` exists, backed by `FLAG_*` environment values until PostHog clears the privacy review | PostHog feature flags behind `lib/flags.ts`, read server-side and passed as props | One typed module (D-11); targeting by organisation for enterprise pilots without a second service. `bulkImport` (default on) is the first consumer |
| Passkeys | **Reuse** | Browser WebAuthn API (no dependency); server library chosen by the backend | SEC-1 |
| Accessible primitives | **Installed** (2026-11-03) | `react-aria-components` 1.22 with `@internationalized/date` | Unstyled, WAI-ARIA-complete combobox (IC-05), time-zone-aware date and time windows (IC-08), dialog, menu, tabs and switch; about 55 `components/ui/` primitives wrap it, so the look stays bespoke. The data table is a native table with its own selection, row menu and phone cards (rebuilt 2026-11-05) rather than React Aria's table; keyboard drag and drop (IC-40, IC-68) is not built yet |
| Enterprise SSO and provisioning | **Approved** for the backend (2026-10-10) | WorkOS (SAML, OIDC, SCIM, admin portal) | One integration covers every identity provider; its admin portal matches PG-60's self-service setup; testing uses WorkOS's test provider |

---

## 16. Naming Conventions

| Thing | Convention | Example |
| --- | --- | --- |
| Component files | kebab-case matching PascalCase export | `load-timeline.tsx` → `LoadTimeline` |
| Hooks | `use-<resource>.ts`, exports `useX` | `use-loads.ts` → `useLoads`, `useLoad` |
| Server Actions | `<verb>-<noun>.ts`, exported camelCase verb phrase | `book-load.ts` → `bookLoad` |
| Route Handlers | `app/api/<resource>/route.ts` | `app/api/loads/[loadId]/positions/route.ts` |
| Types | `lib/types/<domain>.ts`, PascalCase | `Load`, `Bid`, `Invoice` (re-exported from contract via `z.infer`) |
| Schemas | camelCase + `Schema` | `postLoadSchema` |
| Constants | SCREAMING_SNAKE for scalars, camelCase for maps | `TRACKING_STALE_MINUTES`, `loadStatusLabels` |
| Enums | `lib/enums/<name>.ts`, singular | `load-status.ts` |
| Query keys | `<resource>Keys` factory | `loadKeys.detail(id)` |
| Test files | colocated `.test.ts(x)`; E2E in a top-level `e2e/` folder once Playwright is approved | `load-transitions.test.ts` |
| Design OS IDs | `PG-`, `SC-`, `SH-`, `IC-`, `XF-`, `XD-`, `XS-` cited in commit messages and PR titles | `feat(PG-27): lane step (SC-27.2)` |

---

## 17. Code Splitting and Lazy Loading

- Route-level splitting is automatic per `page.tsx`.
- **Heavy client libraries load only where used:** the map (IC-30) and charts (IC-45) are imported with `next/dynamic` and `ssr: false`, rendered after their text equivalents.
- **Role isolation:** internal tools, driver workflow and shipper/carrier workspaces share no client bundles beyond `components/ui/` and providers.
- Help search index loads on first focus of the search (SC-06.1).
- Processor payment SDK loads only on PG-49, PG-31 and onboarding billing steps.
- Dialog contents (IC-41) that are not needed at page load are dynamically imported.

---

## 18. Performance Strategy

| Target (p75, mid-range phone, 4G) | Budget |
| --- | --- |
| LCP | ≤ 2.5 s (PG-01: ≤ 2.0 s) |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| JS per route (compressed, initial) | ≤ 170 KB public, ≤ 250 KB workspace, ≤ 150 KB driver |

Techniques: server components by default, with client components only for interaction; streaming with per-section Suspense (SSB-1); `HydrationBoundary` prefetch; static generation for public pages (Phase 3 §3.1); ISR for carrier profiles with tag revalidation; cursor pagination everywhere; polling paused when hidden; position subscriptions only for loads in view; Next.js `Image` for all images; fonts via `next/font` (exists); no client-side totals over large collections.

---

## 19. Security

- Session is an httpOnly cookie (`SESSION_COOKIE`) verified at the edge and on the server; the browser never holds the bearer token (existing design).
- Every Server Action and Route Handler re-checks role and record membership; hiding is never a control (Phase 3 §5).
- Return paths validated by `lib/utils/internal-path.ts`.
- Idempotency keys on booking, bid acceptance, payment and quick pay.
- No raw payment data (A6); no rates in public tracking (BR-21).
- Uploads: type and size checked client-side, scanned server-side; downloads via short-lived signed URLs.
- Content Security Policy set in `next.config.ts` headers, with map tiles, processor and storage origins allow-listed.
- No `console.*` in committed code (host rule 5); service-level logging only.
- **CSRF:** Server Actions rely on the framework's Origin check; `serverActions.allowedOrigins` in `next.config.ts` lists only Haulr origins. Route Handlers that mutate verify `Origin` and use SameSite=Lax cookies (SEC-7).
- **CSP with nonces:** generated per request in `proxy.ts` and passed through headers; `script-src 'self' 'nonce-…' 'strict-dynamic'`; `frame-ancestors 'none'`; `form-action` limited to Haulr and identity-provider origins.
- **Other headers:** HSTS (2 years, preload), `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` allowing camera and geolocation only on driver routes, `X-Content-Type-Options: nosniff`.
- **SSO:** SAML and OIDC exchanges terminate at the backend; the frontend relays through `app/api/auth/sso/[...step]` and never parses assertions. State and nonce parameters are validated server-side.
- **Session hygiene (SSB-10):** on sign-out, account switch, view-as start or end, and SCIM deprovision, the client calls `queryClient.clear()`, removes user-keyed drafts and clears the IndexedDB offline queue after replay or discard.
- **Idle timeout:** the organisation policy (BR-24) is enforced server-side; IC-54 warns 2 minutes before expiry.
- **Secrets in the browser:** only the reveal-once flow (IC-63) ever holds a secret, in component memory, never in query cache, storage or URL.
- **View-as:** the scoped session is read-only at the backend unless consent exists; the frontend additionally hides nothing, but disables blocked actions with the reason (G-5).

---

## 20. Enforcement

Existing ESLint rules in `tools/eslint/rules/` already enforce much of this phase:

| Rule | Enforces |
| --- | --- |
| `page-composes-only` | Pages compose; no inline data or sub-components (§3, §12) |
| `one-component-per-file` | One component per file (§12) |
| `domain-types-in-lib` | Shared types live in `lib/types/` (§16) |
| `api-access-boundary` | Components do not call transport directly (§8, §11) |
| `no-comments` | Host comment policy |
| `application-register-density` | Host styling-register rule (not specified here); off for the cinematic register in `eslint.config.ts`: `app/page.tsx`, `components/home/`, `components/auth/` and two named `components/common/` files |

Proposed additions, each with a colocated `.test.ts` per host convention: a rule forbidding string-literal internal paths in components (use `appRoutes`, IC-51); a rule forbidding `refetchInterval` literals outside feature constants; a rule requiring every exported Server Action and Route Handler to be wrapped by `withAction` or `withHandler` (D-13); and a rule forbidding analytics calls whose event name is not in the §27.1 catalogue. The existing codemod `extract-transport-to-hook` covers moving stray transport calls into hooks.

---

## 21. Observability

- **Tracing:** `instrumentation.ts` registers OpenTelemetry; spans cover route render, Server Action and Route Handler execution, and `backendFetch` calls. The `x-request-id` created in `proxy.ts` becomes the trace attribute and is forwarded to the backend (NFR-OBS-1).
- **Error reporting:** `lib/utils/report-error.ts` is the only reporting entry point. It is called from `error.tsx`, `global-error.tsx`, `withAction`/`withHandler` and the Query client's global `onError`. It attaches release, route, role key (never user identity), error class (Phase 4 §2.2) and correlation ID, and scrubs PII per NFR-PRIV-3.
- **Real-user monitoring:** Web Vitals via `useReportWebVitals` in the root providers, tagged with route and role family (NFR-OBS-3).
- **SLO dashboards and alerts:** built from the metrics above for NFR-AV-1, NFR-AV-2 and NFR-PERF-3, with burn-rate alerts (NFR-OBS-4).
- **Support reference:** E-SERVER and E-CONTRACT messages show the correlation ID so support can find the trace.

## 22. Feature Flags and Configuration

- `lib/validations/env.ts` (D-9): a schema for every environment variable (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_MOCKS`, `JWT_PUBLIC_KEY`, `CONTRACT_SOURCE`, map and processor keys, telemetry DSNs); parsed on server start.
- `lib/flags.ts` (D-11): typed flags with a default, owner and removal date. Initial flags: `bulkImport`, `recurringLoads`, `spendApprovals`, `amendments`, `sso`, `scim`, `apiKeys`, `webhooks`, `edi`, `reports`, `viewAs`, `passkeys`, `driverServiceWorker`.
- Flags gate availability, never authorisation. A flagged-off capability returns E-FORBIDDEN with "not yet available for your organisation", and the spec's status for it is still tracked in Phase 8.
- Flags past their removal date fail CI (an ESLint rule or a test in `lib/flags.test.ts`).

## 23. Caching and Revalidation

| Data | Server cache | Client cache (TanStack Query) |
| --- | --- | --- |
| Public pages (PG-01, PG-05 shell, PG-06, PG-07, PG-09) | Static or ISR; revalidate by tag on content change | — |
| Carrier profiles (PG-03) | ISR 1 h; tag `carrier:<id>` revalidated on compliance change | — |
| Authenticated reads | `no-store` (existing `backendFetch`) | `staleTime` 60 s default; freshness overrides from Phase 4 §2.6 |
| Polled reads | `no-store` | `refetchInterval` from §13; `placeholderData` keeps previous |
| Mutations | — | Invalidate by key factory; optimistic only where Phase 5 says so |
| Reference data (enums, facilities) | — | `staleTime` 10 min; invalidated by facility mutations |

Query keys always include the organisation ID as their first segment after the resource, so that a cache can never serve another tenant's data even before SSB-10 purges it.

## 24. Tenancy and Session Hygiene

- Organisation context is resolved from the session on the server; client components never pass an organisation ID to actions (SEC-5).
- Multi-role users switch role roots without re-authenticating; switching organisation is not supported (one membership per user, Phase 1 §7.4).
- View-as sessions (XS-16) use a separate cookie and query client instance; ending them restores the agent's session with a clean cache.
- Local persistence keys include the user ID and organisation ID; SSB-10 purges them.

## 25. Internationalisation Readiness

- All copy in constants grouped by feature (`lib/<feature>/constants.ts`), with ICU-style placeholders for variables and plurals, so a translation layer can wrap them without code changes (NFR-I18N-1).
- Dates, times, numbers, currency, distances and weights go through `lib/utils/date-formatter.ts`, `currency.ts` and `units.ts` with an explicit locale (default `en-US`) and time zone.
- No sentence is assembled from fragments; every sentence with variables is one template.
- `lang` is set on `<html>`; user-generated content (notes, messages) is rendered with `dir="auto"`.

## 26. Concurrency

- Mutable DTOs carry `version` (D-12). Hooks send it; `withAction` maps 412 to E-PRECONDITION.
- IC-67 resolves conflicts in the UI; hooks expose `{ conflict, latest }` for it.
- Idempotency keys (`nanoid`) on every money-committing and state-transition mutation; retries reuse the key.
- Queue claims (IC-47) use the same version mechanism.

## 27. Analytics Event Catalogue

Every analytics event is named `<domain>.<object>.<verb>` in lower case, with multi-word segments in snake_case (`auth.sign_in.succeeded`, `load_board.search.saved`) and the verb in the past tense; where the object is the domain's own record it is omitted (`load.posted`, `bid.accepted`, as in Phase 4 §2.7). Phase 4 names are canonical: a Phase 5 section that records the same action on the same page uses the Phase 4 name, and each area keeps the one domain Phase 4 gives it (`pricing`, not `lane`; `driver`, not `trip`; `billing.method`, not `payment_method`). Properties carry only IDs, enums, counts and durations, never personal data (NFR-PRIV-3). Audit events (Phase 4 §2.7, SH-11) are a separate namespace and are not listed here.

One action, one event: where a specific event exists, the generic one is not also sent for that action. So `load.cancelled` replaces `load.action.performed`, `notification.all_read` replaces `notification.feed.marked_read`, `claim.resolution.accepted` replaces `claim.resolution.decided`, `exception.claimed` replaces `exception.ownership.changed`, and `saved_search.alert.paused` replaces `saved_search.alert.updated`, each for that action only.

The catalogue lives in `lib/constants.ts` as a typed map, so an unknown event name fails type-checking. Each KPI's source events:

| KPI | Events |
| --- | --- |
| KPI-01 Quote-to-post | `load.quote.requested`, `quote.custom.requested`, `quote.custom.accepted`, `load.posted` |
| KPI-02 Time to coverage | `load.posted`, `load.booked` |
| KPI-03 Self-serve booking | `load.booked` (property `actorType`) |
| KPI-04 On-time | `stop.arrived`, `stop.departed` (server) |
| KPI-05 Tracking compliance | `position.received` (server aggregate) |
| KPI-06 POD to verified | `driver.pod.captured` (PG-39), `pod.verification.completed` (PG-23) |
| KPI-07 Days to pay | `settlement.paid` |
| KPI-08 Carrier repeat booking | `load.booked` (property `carrierId`) |
| KPI-09 Shipper net revenue retention | Finance ledger, not product events |
| KPI-10 Operations touches | `exception.resolved`, operations `actorType` on any mutation |
| KPI-11 Disputed invoices | `invoice.disputed`, `invoice.issued` |
| KPI-12 Task success | Research tooling, not product events |
| Fleet planning (PG-65) | `fleet.plan.viewed`, `fleet.plan.window_filled`, `fleet.plan.load_moved` |
| Enterprise adoption | `load.import.confirmed`, `approval.decided`, `security.sso.enforced`, `integration.key.created` |

`stop.arrived`, `stop.departed`, `position.received`, `settlement.paid` and `invoice.issued` are recorded by the backend rather than by a page or section, so they appear in the KPI table only.

### 27.1 Event catalogue

240 events across 50 domains. Each is listed once with every page (PG-) and section (SH-, SC-) that emits it; its properties are stated where it is emitted (Phase 4 implementation notes, Phase 5 technical notes). An event not in this table must be added here before it is emitted.

| Domain | Event | Emitted by |
| --- | --- | --- |
| accessorial | `accessorial.approved` | PG-40 |
|  | `accessorial.request.submitted` | SC-40.9 |
| account | `account.standing_notice.fix_followed` | SH-06 |
|  | `account.standing_notice.viewed` | SH-06 |
| admin | `admin.account.changed` | PG-52, SC-52.2 |
|  | `admin.account.searched` | PG-52 |
|  | `admin.config.changed` | PG-25, SC-25.2 |
|  | `admin.config.previewed` | PG-25 |
| amendment | `amendment.decided` | PG-64, SC-64.3 |
|  | `amendment.review.opened` | PG-35 |
|  | `amendment.viewed` | PG-64 |
| approval | `approval.decided` | PG-58, SC-58.3 |
|  | `approval.requested` | PG-58 |
| audit | `audit.exported` | PG-63, SH-11 |
|  | `audit.searched` | PG-63, SH-11 |
| auth | `auth.account.registered` | PG-11, SC-11.2 |
|  | `auth.email.verified` | PG-14, SC-14.1 |
|  | `auth.mfa.failed` | PG-14 |
|  | `auth.mfa.verified` | PG-14, SC-14.2 |
|  | `auth.password.reset` | PG-13, SC-13.1 |
|  | `auth.recovery.followed` | SC-10.2 |
|  | `auth.registration.failed` | PG-11 |
|  | `auth.reset.requested` | PG-12, SC-12.1 |
|  | `auth.side.selected` | SC-11.1 |
|  | `auth.sign_in.failed` | PG-10, SC-10.1 |
|  | `auth.sign_in.succeeded` | PG-10, SC-10.1 |
|  | `auth.sso.completed` | SC-10.3 |
|  | `auth.sso.redirected` | PG-10, SC-10.3 |
| bid | `bid.accepted` | PG-28, SC-28.3 |
|  | `bid.approval.requested` | PG-28 |
|  | `bid.comparison.opened` | SC-28.2 |
|  | `bid.countered` | PG-28, SC-28.3 |
|  | `bid.declined` | PG-28, SC-28.3 |
|  | `bid.submitted` | SC-40.4 |
| billing | `billing.credit_increase.requested` | SC-49.3 |
|  | `billing.method.added` | PG-49, SC-49.2 |
|  | `billing.method.defaulted` | PG-49 |
|  | `billing.method.removed` | PG-49 |
|  | `billing.method.verified` | PG-49 |
| carrier | `carrier.preferred.added` | PG-03, PG-29, SC-03.3 |
|  | `carrier.preferred.removed` | PG-29, SC-03.3 |
|  | `carrier.profile.viewed` | PG-03, SC-03.1 |
| claim | `claim.filed` | PG-45, SC-45.1 |
|  | `claim.list.filtered` | PG-44 |
|  | `claim.list.viewed` | PG-44 |
|  | `claim.resolution.accepted` | PG-45 |
|  | `claim.resolution.decided` | SC-45.4 |
|  | `claim.responded` | PG-45, SC-45.3 |
|  | `claim.start.opened` | SC-40.13 |
| compliance | `compliance.affected_load.opened` | SC-22.3 |
|  | `compliance.authority.looked_up` | PG-17, SC-17.2 |
|  | `compliance.event.opened` | PG-22 |
|  | `compliance.monitoring.acknowledged` | SC-22.2 |
|  | `compliance.queue.viewed` | PG-22 |
|  | `compliance.vetting.decided` | PG-51, SC-51.4 |
|  | `compliance.vetting_source.refreshed` | SC-51.1 |
| dashboard | `dashboard.active_load.opened` | SC-19.2 |
|  | `dashboard.attention.acted` | PG-18, SH-07 |
|  | `dashboard.attention.opened` | SH-07 |
|  | `dashboard.carrier.viewed` | PG-19 |
|  | `dashboard.load_count.opened` | SC-18.2 |
|  | `dashboard.metric.drilled` | SH-08 |
|  | `dashboard.metric_period.changed` | SH-08 |
|  | `dashboard.pay_outlook.opened` | SC-19.4 |
|  | `dashboard.shipper.viewed` | PG-18 |
| document | `document.compliance.replaced` | SC-43.2 |
|  | `document.downloaded` | PG-43, SH-03 |
|  | `document.previewed` | PG-43 |
|  | `document.uploaded` | PG-43, SH-03 |
| driver | `driver.contact.opened` | SC-39.7 |
|  | `driver.event.undone` | PG-39 |
|  | `driver.home.viewed` | PG-20 |
|  | `driver.issue.reported` | PG-39, SC-39.4 |
|  | `driver.location_consent.decided` | SC-15.2 |
|  | `driver.pod.captured` | PG-39, SC-39.3 |
|  | `driver.queue.drained` | PG-20, SC-20.3 |
|  | `driver.stop_event.recorded` | PG-39, SC-39.2 |
|  | `driver.trip.opened` | SC-20.1 |
|  | `driver.upcoming_trip.opened` | SC-20.2 |
| exception | `exception.claim.requested` | PG-21, SC-21.1 |
|  | `exception.claimed` | PG-50, SC-40.12 |
|  | `exception.context.opened` | SC-50.2 |
|  | `exception.ownership.changed` | SC-50.4 |
|  | `exception.resolved` | PG-50, SC-50.3 |
|  | `exception.retendered` | PG-50 |
| facility | `facility.created` | PG-32, SC-32.2 |
|  | `facility.geocode.adjusted` | PG-32 |
|  | `facility.updated` | PG-32, SC-32.2 |
| finance | `finance.queue.viewed` | PG-23 |
| fleet | `fleet.driver.invited` | PG-37, SC-37.2 |
|  | `fleet.plan.conflict_resolved` | SC-65.2 |
|  | `fleet.plan.load_moved` | PG-65, SC-65.3 |
|  | `fleet.plan.viewed` | PG-65, SC-65.1 |
|  | `fleet.plan.window_filled` | PG-65, SC-65.4 |
|  | `fleet.truck.unavailable_set` | PG-65, SC-65.4 |
|  | `fleet.vehicle.added` | PG-37 |
| help | `help.article.opened` | PG-06 |
|  | `help.article.viewed` | PG-07, SC-07.1, SC-07.3 |
|  | `help.category.opened` | SC-06.2 |
|  | `help.escalation.followed` | SC-06.3 |
|  | `help.feedback.submitted` | PG-07, SC-07.2 |
|  | `help.search.no_results_returned` | PG-06, SC-06.1 |
|  | `help.search.performed` | PG-06, SC-06.1 |
| integration | `integration.key.created` | PG-61 |
|  | `integration.webhook.tested` | PG-61 |
| invoice | `invoice.batch_pay.confirmed` | PG-30, SC-30.3 |
|  | `invoice.disputed` | PG-31, SC-31.4 |
|  | `invoice.list.viewed` | PG-30 |
|  | `invoice.paid` | PG-31, SC-31.3 |
|  | `invoice.statement.downloaded` | PG-30 |
|  | `invoice.viewed` | PG-31, SC-31.1 |
| legal | `legal.document.viewed` | PG-09, SC-09.1 |
| load | `load.action.performed` | SC-40.2 |
|  | `load.amendment.proposed` | PG-40, SC-40.16 |
|  | `load.approval.decided` | PG-40 |
|  | `load.approval.requested` | PG-27, SC-27.6 |
|  | `load.assigned` | PG-35, SH-15, SC-34.4 |
|  | `load.assignment.deferred` | SC-34.4 |
|  | `load.booked` | PG-34, SC-34.3 |
|  | `load.booking.blocked` | SC-34.2 |
|  | `load.booking.conflicted` | PG-34 |
|  | `load.booking.started` | PG-34 |
|  | `load.cancelled` | PG-40 |
|  | `load.draft.freight_completed` | SC-27.3 |
|  | `load.draft.lane_completed` | SC-27.2 |
|  | `load.draft.strategy_selected` | SC-27.5 |
|  | `load.export.requested` | PG-26, SC-26.3 |
|  | `load.import.confirmed` | PG-56, SC-56.3 |
|  | `load.import.started` | PG-56, SC-56.1 |
|  | `load.import.validated` | PG-56, SC-56.2 |
|  | `load.instructions.updated` | SC-40.3 |
|  | `load.list.filtered` | PG-26 |
|  | `load.list.viewed` | PG-26, PG-35 |
|  | `load.posted` | PG-27, SC-27.6 |
|  | `load.quote.expired` | PG-27, SC-27.4 |
|  | `load.quote.requested` | PG-27, SC-27.4 |
|  | `load.recommendation.booked` | SC-19.3 |
|  | `load.recommendation.dismissed` | SC-19.3 |
|  | `load.recommendation.opened` | PG-19, SC-19.3 |
|  | `load.recurrence.changed` | PG-57 |
|  | `load.template.saved` | PG-57 |
|  | `load.template.used` | PG-57 |
|  | `load.terms.viewed` | SC-34.1 |
|  | `load.timeline.filtered` | SH-01 |
|  | `load.timeline_event.expanded` | SH-01 |
|  | `load.viewed` | PG-40 |
|  | `load.watch.toggled` | PG-36 |
| load_board | `load_board.load.opened` | PG-33 |
|  | `load_board.search.performed` | PG-33, SC-33.1 |
|  | `load_board.search.saved` | PG-33, SC-33.4 |
| marketing | `marketing.home.viewed` | PG-01 |
|  | `marketing.journey.selected` | PG-01, SC-01.1 |
| message | `message.send.failed` | PG-41 |
|  | `message.sent` | PG-41, SH-04 |
| money | `money.breakdown.opened` | SH-14 |
| notification | `notification.all_read` | PG-42 |
|  | `notification.feed.marked_read` | SC-42.2 |
|  | `notification.opened` | PG-42 |
| onboarding | `onboarding.carrier.approved` | SC-17.6 |
|  | `onboarding.carrier.capability_saved` | SC-17.3 |
|  | `onboarding.carrier.documents_completed` | SC-17.4 |
|  | `onboarding.carrier.step_completed` | PG-17, SC-17.1 |
|  | `onboarding.carrier.submitted` | PG-17, SC-17.6 |
|  | `onboarding.guide.dismissed` | SH-12 |
|  | `onboarding.shipper.billing_chosen` | SC-16.3 |
|  | `onboarding.shipper.completed` | PG-16 |
|  | `onboarding.shipper.credit_declined` | PG-16 |
|  | `onboarding.shipper.profile_saved` | SC-16.2 |
|  | `onboarding.shipper.step_completed` | PG-16, SC-16.1 |
|  | `onboarding.shipper.team_invited` | SC-16.4 |
|  | `onboarding.task.opened` | SH-12 |
| ops | `ops.coverage.retendered` | SC-21.2 |
|  | `ops.dashboard.viewed` | PG-21 |
|  | `ops.tracking_health.stale_opened` | SC-21.3 |
| payout | `payout.retry.requested` | PG-23, SC-23.4 |
| pod | `pod.verification.completed` | PG-23, SC-23.1 |
| pricing | `pricing.estimate.converted` | PG-05, SC-05.4 |
|  | `pricing.estimate.delivered` | PG-05, SC-05.2 |
|  | `pricing.estimate.rate_limited` | PG-05, SC-05.2 |
|  | `pricing.estimate.requested` | PG-05, SC-05.1 |
|  | `pricing.estimate.saved` | SC-05.4 |
|  | `pricing.estimate.started` | SC-01.2 |
|  | `pricing.trend.explored` | SC-05.3 |
| profile | `profile.email.change_requested` | PG-46 |
|  | `profile.updated` | PG-46 |
| quote | `quote.custom.accepted` | SC-27.7 |
|  | `quote.custom.claimed` | PG-66, SC-66.1 |
|  | `quote.custom.declined` | PG-66, SC-66.3 |
|  | `quote.custom.lapsed` | SC-27.7 |
|  | `quote.custom.priced` | PG-66, SC-66.3 |
|  | `quote.custom.requested` | SC-27.7 |
| rating | `rating.counterparty.submitted` | SH-10 |
| report | `report.exported` | PG-59 |
|  | `report.scheduled` | PG-59 |
|  | `report.viewed` | PG-59, SC-59.1 |
| saved_search | `saved_search.alert.paused` | SC-36.2 |
|  | `saved_search.alert.updated` | PG-36 |
|  | `saved_search.deleted` | SC-36.2 |
|  | `saved_search.opened` | PG-36 |
| scorecard | `scorecard.definition.opened` | SH-09 |
| security | `security.sso.configured` | PG-60 |
|  | `security.sso.enforced` | PG-60 |
| settings | `settings.mfa.enrolled` | PG-47 |
|  | `settings.notification.updated` | PG-47 |
|  | `settings.sessions.revoked` | PG-47 |
| settlement | `settlement.dispute.started` | SC-38.4 |
|  | `settlement.list.viewed` | PG-38 |
|  | `settlement.quick_pay.requested` | PG-38, SC-38.3 |
|  | `settlement.remittance.downloaded` | PG-38 |
| shipper | `shipper.profile.viewed` | PG-04, SC-04.1 |
| support | `support.requester.looked_up` | SC-24.3 |
|  | `support.ticket.created` | PG-08, SC-08.1 |
|  | `support.ticket.failed` | PG-08 |
|  | `support.ticket.opened` | PG-24 |
|  | `support.ticket.replied` | PG-24 |
|  | `support.view_as.ended` | PG-24 |
|  | `support.view_as.started` | PG-24, SC-24.4 |
| system | `system.error.retried` | PG-54, SC-54.1 |
|  | `system.error.viewed` | PG-54, SC-54.1 |
|  | `system.forbidden.viewed` | PG-55, SC-55.1 |
|  | `system.not_found.viewed` | PG-53, SC-53.1 |
| team | `team.invitation.accepted` | PG-15, SC-15.1 |
|  | `team.invitation.failed` | PG-15 |
|  | `team.invitation.sent` | PG-48, SC-48.3 |
|  | `team.member.removed` | PG-48 |
|  | `team.organization_details.saved` | SC-48.1 |
|  | `team.role.changed` | PG-48 |
|  | `team.spend_limit.set` | PG-48 |
| tender | `tender.rule.saved` | PG-29, SC-29.2 |
|  | `tender.waterfall.skipped` | SC-28.4 |
| thread | `thread.opened` | PG-41 |
| tracking | `tracking.check_call.requested` | SH-02 |
|  | `tracking.link.bulk_created` | PG-26, SC-26.3 |
|  | `tracking.link.created` | PG-40, SC-40.15 |
|  | `tracking.link.shared` | SC-40.15 |
|  | `tracking.page.viewed` | PG-02, SC-02.1 |
|  | `tracking.position.viewed` | SH-02 |
|  | `tracking.public.conversion_followed` | SC-02.3 |
|  | `tracking.token.expired` | PG-02 |
|  | `tracking.token.rejected` | PG-02 |

## 28. Error Taxonomy Implementation

- `lib/utils/action-result.ts` (exists) maps HTTP status and parse failures to the classes in Phase 4 §2.2 and returns `{ class, messageKey, retryAfter?, correlationId? }`.
- `ERROR_COPY` in `lib/errors/constants.ts` (exists, with `ERROR_CLASSES` and the read retry delays) holds one message per class; sections add a context phrase from their feature constants.
- The Query client's `retry` function (exists, `provider.tsx`) implements the automatic-retry column of Phase 4 §2.2: reads only, E-SERVER and E-UNAVAILABLE, with the stated delays; never for mutations without idempotency keys.
- `components/common/section-state.tsx` (exists, with `section-failure.tsx`) renders LS, E and EM classes consistently for every section.

---

Previous: [Phase 6 — Interaction Contracts](./phase-6-interaction-contracts.md) · Next: [Phase 8 — Implementation Roadmap](./phase-8-implementation-roadmap.md)
