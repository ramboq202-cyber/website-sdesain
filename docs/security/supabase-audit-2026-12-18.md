# SDESAIN Supabase Audit — 18 December 2026

Project: `sdesainpercetakan`
Project ref: `nbhgdyhcjcblbrzeyqiy`
Region: `eu-west-1`
Project status at audit: `ACTIVE_HEALTHY`
Repository branch: `feat/sdesain-commerce-readiness`
Audit mode: read-only. No Supabase schema, data, policies, permissions, or Auth settings were changed.

## Confirmed inventory

- Public schema has 31 business tables (profiles/admin_users, categories/products, options/variants/pricing rules, customer addresses/carts/wishlists, orders/order items/history, payments/events/refunds, shipments/production jobs, design files/approvals, pages/sections/blog/portfolio/FAQ/outlets/banners/reviews/complaints, inventory/stock movements/promotions/coupons/notifications/activity logs/system settings).
- RLS enabled on all business tables returned by table inventory.
- 67 public RLS policies exist.
- `auth.users`: 1 user; one active `owner` row exists in `public.admin_users`.
- `public.products`: 0 rows; `public.profiles`: 0 rows.
- Storage buckets: 0; storage objects: 0.
- No Edge Functions found.
- Supabase migration list returned empty.
- Public functions: `is_admin()`, `is_owner()` are SECURITY DEFINER with search_path=public; `set_updated_at()` is a trigger function with mutable search_path.
- Security advisors found:
  - `is_admin()` and `is_owner()` EXECUTE granted to PUBLIC, triggering anonymous and authenticated SECURITY DEFINER advisories.
  - Auth leaked-password protection disabled.
  - `set_updated_at()` search_path mutable.
- Performance advisories include multiple permissive policies on a number of tables and 41 unindexed foreign keys (info-level). These need prioritized review, not blanket changes.
- RLS policies are mostly admin_all using `is_admin()`, public read only published/active data, and self-read access to customer rows.

## Important unresolved access issue

The query to `information_schema.role_table_grants` for `anon` and `authenticated` returned REFERENCES/TRIGGER/TRUNCATE grants but no SELECT/INSERT/UPDATE/DELETE grants on the public business tables.

**Consequence:** Data API access may currently be blocked even where a policy appears to allow access. Before changing grants, inspect project API configuration, default privileges, actual effective privileges, and PostgREST schema exposure. Never assume that presence of RLS policies means a role can use the API. Confirm the intended role/table matrix with tests.

## Admin account note

The database contains one active owner row linked to one Auth user. Do not print email, user UUID, password hash, tokens, or other account information in public documentation. Keep the owner assignment as-is until the operator verifies they can sign into the intended Supabase project. Do not create a second admin or change roles in this audit.

## Repository alignment

The current React storefront still uses local demo products and localStorage cart. `src/lib/supabase.ts` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The front-end admin route is still a preparation-only gate, not a protected CRUD UI. No service-role credentials exist in the inspected sample env file.

## Prioritized next steps (proposed; not executed)

1. Inspect project Data API settings, grants/default privileges, exact policy coverage across all public tables, and Auth password-security settings.
2. Restrict EXECUTE on `is_admin()` and `is_owner()` to the minimum role set needed by existing RLS policies (preserve authenticated admin checks). Evaluate whether anon needs no EXECUTE; do not break RLS helper invocations.
3. Add explicit `SET search_path = ...` to trigger function `set_updated_at()` if a source migration is agreed.
4. Enable leaked-password protection in Auth project settings after review.
5. Design public read/write privileges with least privilege for published catalog/CMS reads and server-side order RPC/Edge Function writes; customer-sensitive tables remain private.
6. Configure private design upload bucket with authenticated, scoped policies (customer/order owner and admin only); choose file limits and MIME allow-list from business needs.
7. Add migration files to repository and a staging/branch testing routine. Current database has no recorded migrations, so first establish migration baseline without destructive reset.
8. Seed verified catalog only after product list, prices, pricing basis, units, MOQ, variants, images, and stock behavior are confirmed.
9. Integrate client-side publishable key only; never expose service-role/secret keys.
10. Add server-side validated order creation, status transitions, payment provider integration only after provider details exist; perform anon/customer/admin security tests before enabling checkout.
11. Connect CMS/admin routes only after Auth, RLS, and storage policies have been verified.

## Current go-live status

- Storefront foundation CI: PASS (GitHub Actions run 50182936262; branch base commit 98a8893ffa7a0992e652ad69e4743f55a5e5b4ee).
- Supabase live schema integration: NOT READY.
- Product catalog in Supabase: NOT READY (zero product rows).
- Customer profile population: NOT READY (zero profiles; one auth user).
- Storage uploads: NOT READY (zero buckets).
- Admin UI CRUD: NOT READY.
- Customer checkout/orders: NOT READY.
- Payments: NOT READY.
- Deployment: NOT verified in this audit.

This audit is evidence, not permission to mutate the live database. Apply future changes only through reviewed, additive migrations and test before production.
