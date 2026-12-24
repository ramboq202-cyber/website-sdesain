# SDESAIN Commerce Readiness Implementation Plan

> Execute on `feat/sdesain-commerce-readiness`; do not merge or deploy without explicit approval.

**Goal:** Turn the existing storefront foundation into a reliable order-ready website, with no fake transaction states and no guessed business data.

**Base:** `feat/sdesain-website-foundation` at commit `98a8893ffa7a0992e652ad69e4743f55a5e5b4ee`.

## Constraints
- Preserve existing React/Vite/TypeScript stack, UI, assets, and working behavior.
- Do not modify `main`, merge, deploy, or change live database objects without approval.
- Never invent official prices, contact details, outlet addresses, stock, payment instructions, or credentials.
- Never put Supabase service-role keys, database passwords, or admin secrets in frontend code or repository.
- Use migrations that are additive, reversible, and reviewed; inspect live schema before applying anything.
- Checkout is not enabled until server-side order validation and order lifecycle tests pass.
- Admin is not enabled until Auth, role authorization, and RLS are tested for anon/customer/admin.
- Every implementation task follows test-first RED → GREEN and must pass the complete CI suite.

## Workstreams

### A. Product configurator and customer cart
- [ ] Audit current product data and cart behavior.
- [ ] Define product/variant/SKU/pricing contract supporting option combinations, MOQ, quantity unit, availability, and price basis.
- [ ] Add validated sticker and large-format calculators only after receiving verified pricing rules; until then show dimension/area/quantity calculations without a fabricated price.
- [ ] Add artwork upload UX with file type/size validation and private storage policy once Supabase storage is audited.
- [ ] Add customer order request flow with explicit quote-required status; do not call it checkout/payment.
- [ ] Add tests for boundaries, invalid dimensions, minimum quantities, variants, and cart persistence.

### B. Supabase audit and foundation
- [ ] Connect the user's Supabase workspace through the Supabase integration.
- [ ] Inventory project, schemas, tables, columns, functions, triggers, policies, buckets, Auth settings, and existing data.
- [ ] Compare live objects with existing source/docs; do not drop, rename, or overwrite existing objects.
- [ ] Propose additive migrations and rollback SQL; obtain approval before applying any live schema/data changes.
- [ ] Test RLS as anon, customer, and admin; verify draft content and customer records are private.
- [ ] Configure public-safe Vite environment variables only; keep service credentials server-side.

### C. Customer order lifecycle
- [ ] Implement customer auth only if the intended checkout requires accounts; otherwise support safe guest quote requests.
- [ ] Create server-validated order and order-item records with immutable price snapshots and unique order references.
- [ ] Add status transitions and customer tracking that reveal only the customer's own orders.
- [ ] Add upload storage policies and order attachment access controls.
- [ ] Enable payment only after a real provider and credentials are explicitly configured and verified.
- [ ] Add tests for duplicate submission, tampering, ownership, invalid status transitions, and unauthorized reads/writes.

### D. Admin CMS and operations
- [ ] Implement protected admin entry and server/database-enforced roles.
- [ ] Implement CRUD for categories, products, options/variants, and media.
- [ ] Implement order queue, customer view with least privilege, quote workflow, and status updates.
- [ ] Implement CMS for pages, blog, portfolio, testimonials, FAQ, and announcement bar.
- [ ] Add success/failure notifications and audit log without leaking secrets or personal data.
- [ ] Test direct URL access, anon access, customer access, admin access, and draft/public visibility.

### E. Release readiness
- [ ] Full automated test/typecheck/build suite.
- [ ] Browser QA at desktop/tablet/mobile, keyboard/focus, reduced motion, broken images, and error states.
- [ ] Security review of RLS, storage, auth, environment variables, and browser bundle.
- [ ] Verify hosting configuration and SPA fallback; prepare rollback steps.
- [ ] Provide handover: configured environment names, migrations, admin setup, operational guide, known limitations.
- [ ] Mark each feature LULUS / GAGAL / BELUM DAPAT DIUJI with evidence.

## External prerequisites
- User must connect Supabase before live project inspection.
- User must provide/confirm official price matrices, MOQ, units, and pricing formulas before live price calculation.
- User must confirm official WhatsApp/email/address and payment provider details before publishing contact/payment workflows.
- User must approve any live database migration and production deployment.
