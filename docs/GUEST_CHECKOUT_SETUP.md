# Guest checkout setup

The checkout remains in WhatsApp-request mode until the secure guest-order backend is configured. Do not publish the online checkout switch before completing every step below.

## Required configuration

### Website hosting environment
- `VITE_SUPABASE_URL`: existing Supabase project URL.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: publishable/anon browser key only.
- `VITE_WHATSAPP_NUMBER`: store WhatsApp number in international digits, without `+`.
- `VITE_TURNSTILE_SITE_KEY`: Cloudflare Turnstile site key registered for the exact production website hostname.

### Supabase Edge Function secrets
Set these in Supabase Edge Function secrets:
- `TURNSTILE_SECRET_KEY`: Turnstile secret key. Never put this in Vite variables or browser code.
- `ALLOWED_ORIGIN`: exact website origin, e.g. `https://shop.example.com` (no trailing slash).
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role key, server-side only. Supabase normally injects this into Edge Functions; confirm it exists in the function environment. Never expose it to the browser.

## Deployment order

1. Confirm that products and their option values are created in Admin Catalog, have valid prices/minimum quantities, and are published. The connected database currently has zero product rows, so checkout cannot create a real product order until the catalog is populated.
2. Register a Cloudflare Turnstile widget for the production hostname and configure the site key in the website host.
3. Apply `supabase/migrations/20261218010000_secure_guest_order_creation.sql` to the intended Supabase project.
4. Deploy `supabase/functions/create-guest-order/index.ts` as the `create-guest-order` Edge Function with JWT verification disabled only because the function performs Turnstile verification itself. Keep the service-role key exclusively in server-side secrets.
5. Set `TURNSTILE_SECRET_KEY` and `ALLOWED_ORIGIN` in Edge Function secrets, then deploy the frontend.
6. Test one real low-risk order end-to-end: verify it appears in Admin > Pesanan, customer/item snapshots are correct, admin can update status, and no payment is marked paid automatically.

## Important behavior and limitations

- The backend calculates item prices from the current published product price and selected active option price deltas. It ignores browser-submitted prices.
- Products with `pricing_type = quote` or no starting price are saved with zero price and must be quoted by admin; the admin UI labels this as awaiting price confirmation.
- Shipping and discounts are zero until admin confirms them. This flow does not collect money and does not integrate a payment gateway.
- The function is not deployed and the migration is not applied by this code change. This avoids changing the live database before configuration and a reviewed test.
- Add explicit rate limiting/abuse monitoring before a high-volume public launch. Turnstile is a bot check, not a complete rate limiter.
