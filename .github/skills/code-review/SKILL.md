---
name: code-review
description: Review SDESAIN website changes for regressions, security issues, data integrity, and maintainability.
---

# Code Review — SDESAIN

Review the diff, not assumptions. Prioritize findings by severity.

## Review order
1. Security: exposed secrets, auth bypass, weak admin authorization, unsafe uploads, XSS, unsafe HTML rendering.
2. Data integrity: accidental destructive writes, incorrect pricing, order duplication, inconsistent CMS state.
3. Regression: broken existing routes, forms, calculations, responsive layout, or admin workflows.
4. Accessibility: labels, keyboard navigation, focus, contrast, reduced motion.
5. Reliability: loading/error/empty states, network failures, retries, validation.
6. Maintainability: duplication, unnecessary dependencies, unclear boundaries.

## SDESAIN-specific checks
- Official logos remain unchanged.
- Existing content and features are retained unless explicitly approved.
- Product prices and calculator units are not silently changed.
- Public pages cannot access private admin functions.
- CMS save/publish actions give clear success and failure feedback.
- No external reference-site tracking code or unwanted links are introduced.

## Review format
For each finding include severity, file/line, concrete failure scenario, and recommended fix. Distinguish confirmed defects from questions or risks. Do not claim a test passed unless it was actually run.