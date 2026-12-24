---
name: supabase-development
description: Develop and review SDESAIN Supabase integrations, schema, authentication, storage, and row-level security safely.
---

# Supabase Development — SDESAIN

## Mandatory discovery
- Inspect existing migrations, schema, generated types, client initialization, auth flow, storage buckets, and RLS policies.
- Confirm the actual project schema before writing SQL.
- Prefer additive, reversible migrations. Never drop or rename production objects without explicit approval and a migration plan.
- Do not assume a table or column exists based only on a prior discussion.

## Security
- Browser code may contain only the Supabase project URL and publishable/anon key.
- Never place `service_role`, database passwords, access tokens, admin PINs, or private credentials in source code, commits, screenshots, or logs.
- Enforce authorization with RLS and server-side checks; hiding a button is not authorization.
- Test both allowed and denied access for anonymous, authenticated, and admin roles.
- Keep admin actions server-validated and audit sensitive changes where the current schema supports it.
- Validate uploads by type, size, ownership, and storage policy.

## Existing SDESAIN CMS context (verify against live schema)
Previously discussed tables include `cms_activity_logs`, `cms_blog_categories`, `cms_blog_posts`, and `cms_pages`, plus `cms_is_admin`. Treat these as historical clues, not guaranteed current schema.

## Required output for a database change
1. Current schema evidence.
2. Migration SQL and rollback strategy.
3. RLS policy impact.
4. Authenticated/anonymous/admin test cases.
5. Deployment steps and post-deployment verification.