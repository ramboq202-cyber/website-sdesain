# SDESAIN Website Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver phase 1 of the SDESAIN website: branded responsive storefront foundation aligned with the supplied reference, using the original brand logos and working navigation for core storefront pages.

**Architecture:** Keep the existing React/Vite/TypeScript application. Improve the shared shell and storefront pages using reusable components and existing routing; preserve demo data as explicitly labeled until real product data is connected.

**Tech Stack:** React 19, Vite 7, TypeScript 5.9, React Router 7, Framer Motion 12, lucide-react. Supabase remains unconfigured until schema and policies are audited.

**Spec:** `docs/superpowers/specs/2026-12-18-sdesain-website-design.md`

## Global Constraints
- Preserve the official logo files exactly.
- Use the approved palette `#0B1028`, `#1E2A78`, `#2DE2E6`, `#B7F7F8`, `#F4FEFF`.
- Do not invent business contact details, final prices, branch addresses, payment credentials, or production stock.
- Do not claim Supabase, checkout, payment, email, WhatsApp API, or admin CRUD is active unless verified.
- Do not delete or replace existing database objects.
- Keep public routes usable and responsive; respect reduced-motion preferences.

## Review Focus
- Missing or malformed logo assets must not break page layout; use a neutral fallback until the original file is present.
- Mobile navigation and action icons must remain reachable without horizontal overflow.
- Product images must have meaningful alt text and stable aspect ratios.
- Unknown routes must not silently masquerade as valid content pages.
- Demo pricing and availability must be visibly identified as indicative/sample data.

---

### Task 1: Brand asset integration and shared shell

**Files:**
- Create: `public/assets/brand/logo-horizontal.webp`
- Create: `public/assets/brand/logo-bulat.webp`
- Modify: `index.html`
- Modify: `src/components/Header.tsx`
- Modify: `src/components/Footer.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- Header and footer consume static assets from `/assets/brand/`.
- Favicon consumes `/assets/brand/logo-bulat.webp`.

- [ ] Verify the original uploaded WebP files are copied byte-for-byte into the repository.
- [ ] Add logo images to header and footer with intrinsic aspect ratio and `object-fit: contain`.
- [ ] Add the round logo as favicon and application icon.
- [ ] Add an asset-presence check or test that confirms both paths exist in the production output.
- [ ] Run `npm run typecheck` and `npm run build`; both must pass.

### Task 2: Reference-aligned homepage

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/styles.css`
- Create or modify focused components under `src/components/home/` only if existing patterns warrant them.

**Interfaces:**
- Home consumes categories and featured product data from `src/data.ts`.
- All CTAs navigate to existing relevant routes.

- [ ] Add tests for home section presence, CTA destinations, and responsive content landmarks.
- [ ] Implement reference-aligned hero composition, product imagery area, trust strip, categories, promo, featured products, benefits/consultation, and footer handoff.
- [ ] Use relevant printing imagery; avoid random unrelated stock. Keep sample content visibly indicative.
- [ ] Ensure carousel controls (if implemented in this phase) change slides and have keyboard-accessible labels.
- [ ] Run the focused tests, `npm run typecheck`, and `npm run build`.

### Task 3: Catalog and product detail foundation

**Files:**
- Modify: `src/pages/Catalog.tsx`
- Modify: `src/pages/Product.tsx`
- Modify: `src/data.ts`
- Modify: `src/styles.css`
- Create: focused tests for catalog filters and product detail route behavior.

**Interfaces:**
- Catalog reads product/category data from `src/data.ts`.
- Product detail route reads the product identifier from React Router.
- Existing cart/store interface remains unchanged in this phase unless tests require a minimal compatible extension.

- [ ] Test category filter, text search, sort behavior, unknown product, and image gallery selection.
- [ ] Implement reference-aligned catalog toolbar/category navigation and product card layout.
- [ ] Implement detail gallery thumbnails and product information layout; keep configurator behavior scoped for phase 2.
- [ ] Run focused tests, `npm run typecheck`, and `npm run build`.

### Task 4: Route integrity and responsive QA

**Files:**
- Modify: `src/App.tsx` only where needed.
- Create: route and responsive tests using the test runner selected after inspecting package scripts and dependencies.
- Modify: `.github/workflows/ci.yml` only if required by verified test setup.

- [ ] Test all currently implemented primary routes and fallback route.
- [ ] Check keyboard navigation, focus states, image alternatives, and reduced motion.
- [ ] Check desktop, tablet, and mobile breakpoints with browser automation where available.
- [ ] Run all repository checks and record LULUS/GAGAL/BELUM DAPAT DIUJI.
- [ ] Commit each completed task on `feat/sdesain-website-foundation`.

## Later independent plans (not part of this phase)
- Product variants/configurator, cart, and wishlist persistence.
- Supabase schema, migrations, RLS, storage, and customer auth.
- Checkout, order/payment lifecycle, and tracking.
- Admin authentication, authorization, CRUD, CMS, operations, and reporting.
- Full release QA and deployment.
