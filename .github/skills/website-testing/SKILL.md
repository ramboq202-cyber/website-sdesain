---
name: website-testing
description: Verify SDESAIN storefront, ordering, CMS, and admin workflows using the project's existing test stack.
---

# Website Testing — SDESAIN

## Discover before configuring
- Inspect package manager, scripts, framework, routes, and existing tests.
- Reuse an existing test framework if present.
- Add Playwright only after confirming the project setup and approval for dependency changes.
- Never invent test credentials or use production customer data.

## Critical user journeys
1. Public home page loads on desktop and mobile.
2. Product listing, category, and product detail navigation work.
3. Sticker/custom-size calculator validates inputs and computes expected totals.
4. Large-format calculator validates units and dimensions.
5. Design upload and design-request validation work.
6. Order submission handles success, validation errors, and network failure.
7. Admin route rejects anonymous users.
8. Authorized admin can edit, save, and publish permitted CMS content.
9. Save/publish displays success and failure notifications.
10. Public site reflects published content without exposing drafts.

## Test quality
- Assert visible outcomes, not implementation details.
- Include empty, invalid, boundary, and slow-network cases.
- Keep tests deterministic; isolate data and clean up created test records.
- Run relevant tests after each change and the full suite before release.
- Record commands, results, and known gaps honestly.