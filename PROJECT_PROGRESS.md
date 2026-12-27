# PROJECT PROGRESS

## Completed Phases
- **Phase 1 — Foundation**
  - Next.js 16 (App Router, TypeScript, Tailwind CSS), configurable branding, Supabase SSR auth, `proxy.ts`, design system UI, public pages, and PWA manifest/install prompt.
- **Phase 2 — Property Marketplace & Privacy Core**
  - Public/private DB separation (`properties` vs `property_private_details`), private storage buckets, Canvas watermarking, contact-leakage detection, 4-step submission, Admin Approvals queue, OpenStreetMap 1 km approximate circles, and `ENQ-xxxx` enquiry desk.
- **Phase 3 — Professional Network & Requirement Matching**
  - `brokers`, `channel_partners`, `builders`, `builder_projects`, `project_inventory`, `buyer_requirements`, `tenant_requirements`, `requirement_matches`, Channel Partner Hub, and Admin Requirement Matching Engine.
- **Phase 4 — Deal Management & Brokerage Engine**
  - `partnership_deals`, `deal_participants`, `deal_invitations`, `brokerage_agreements`, `brokerage_allocations` (with DB cap-validation trigger), `brokerage_transactions`, `site_visits`, exact-decimal Brokerage Calculation Engine, and Admin Deal Management.
- **Phase 5 — Admin Command Centre & Communication**
  - `enquiry_assignments`, `internal_messages`, `notifications`, `verification_records`, `reports`, `complaints`, Staff RBAC (`hasStaffModuleAccess`), live Admin Overview KPIs, Enquiry Inbox, Verification Centre, Audit Logs viewer, Internal Messaging with leakage flagging, and In-App Notifications.
- **Phase 6 — Testing, Hardening & Acceptance Verification**
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.ts`.
  - Rate limiting (`src/lib/security/rateLimit.ts`) on `/api/enquiries`.
  - Automated unit test suite (`tests/brokerage.test.ts`, `tests/privacy.test.ts`, `tests/matching.test.ts`, `tests/rbac.test.ts`) — 15/15 tests passing.

## Pending Phases
- None (All 6 MVP development phases implemented).

## Database Migration Status
All 5 sequential Supabase PostgreSQL migrations are authored in `supabase/migrations/`:
1. `202612270001_phase1_foundation.sql`
2. `202612270002_phase2_property_marketplace.sql`
3. `202612270003_phase3_professional_network.sql`
4. `202612270004_phase4_deals_and_brokerage.sql`
5. `202612270005_phase5_admin_and_comms.sql`

## Automated Test & Build Results
- `npm.cmd test` — **Passed** (15/15 tests across 4 suites: Brokerage, Privacy, Matching, RBAC).
- `npm.cmd run lint` — **Passed** (0 errors, 0 warnings).
- `npm.cmd run build` — **Passed** (TypeScript check + Turbopack production build across 49 routes).

## Acceptance Tests Status (1–15)
- **Verified in Code / Automated Unit Tests / RLS Schema:**
  - **TEST 1–3 (Public browsing & zero private data leakage):** Implemented via `PUBLIC_PROPERTY_SELECT`, `toApproxCoordinate()`, separate `property_private_details` table, and `properties` RLS (`status = 'published'`). Verified by `tests/privacy.test.ts`.
  - **TEST 4–5 (Public enquiry -> Reference ID -> Admin management):** Implemented in `/api/enquiries` (`ENQ-xxxx`), `/admin/enquiries`, and `/api/admin/enquiries`.
  - **TEST 6–7 (Owner submission -> Pending Review -> Hidden until approved):** Implemented in `/dashboard/properties/submit`, `/api/properties/submit`, `/dashboard/properties`, and `properties` RLS.
  - **TEST 8–10 (Partnership deals, 2/3-party collaboration, exact brokerage splits):** Implemented in `/dashboard/deals`, `/admin/deals`, `/api/admin/brokerage`, and `calculateBrokerageSplits()`. Verified by `tests/brokerage.test.ts`.
  - **TEST 11 (Unauthorised broker isolation):** Enforced via `is_deal_participant()` RLS on `partnership_deals`, `brokerage_agreements`, and `brokerage_allocations`.
  - **TEST 12 (Staff RBAC permissions):** Enforced via `hasStaffModuleAccess()` and verified by `tests/rbac.test.ts`.
  - **TEST 13 (Audit logging):** Implemented in all sensitive API routes (`submit`, `approvals`, `matching`, `deals`, `brokerage`, `enquiries`, `verification`) writing to append-only `audit_logs`.
  - **TEST 14 (Private storage URLs):** `property-private-docs` bucket is `public: false` with signed URLs generated only for `isInternalStaff` via `/api/admin/approvals`.
  - **TEST 15 (Mobile & desktop):** Responsive Tailwind layouts, mobile drawer nav, and PWA manifest/install prompt.
- **Note on Live End-to-End Execution:** Live database/auth/storage execution against Supabase requires adding your `.env.local` credentials and running the 5 migrations in Supabase SQL Editor.
