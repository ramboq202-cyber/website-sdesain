---
name: frontend-design
description: Safely improve the existing SDESAIN Percetakan storefront and admin UI without rebuilding or changing approved brand assets.
---

# Frontend Design — SDESAIN

## Before editing
- Inspect the complete existing app, routes, components, CSS, assets, and responsive behavior.
- Identify the framework and styling system from actual files; do not assume React, Vite, Next.js, or another stack.
- Capture the current behavior and affected screens before changing them.
- Ask before broad redesigns, route changes, data model changes, or removal of features.

## Brand constraints
- Preserve official logo assets exactly: `logo-horizontal.webp` and `logo-bulat.webp` if present.
- Do not redraw, recolor, crop, stretch, or alter the logo symbol or proportions.
- Brand palette reference: `#0B1028`, `#1E2A78`, `#2DE2E6`, `#B7F7F8`, `#F4FEFF`; use cyan as a prominent accent and avoid a flat navy/blue-dominant result.
- Design direction: modern, futuristic, dynamic, readable, responsive. Motion must remain subtle and respect reduced-motion preferences.

## UX priorities
- Storefront and product discovery.
- Product details and custom-order flow.
- Sticker and large-format pricing calculators.
- Upload design / request design.
- Cart or order submission and clear status feedback.
- Private admin dashboard and editable CMS content.

## Implementation rules
- Reuse existing components and patterns.
- Preserve existing content and working functionality.
- Do not add dependencies without checking the current package manager and obtaining approval.
- Ensure keyboard access, visible focus, semantic controls, labels, contrast, and mobile layouts.
- Never expose admin-only controls or secrets in public client code.
- Report files changed, behavior affected, and verification performed.