# Brand Bloom Labs

Static single-page site for Brand Bloom Labs, hosted on Cloudflare Pages. It has no build
step and no server: the enquiry form saves each entry to a Supabase database table.

## Files

- `index.html`, `work.html`, `privacy.html`, `cookies.html` — the pages
- `assets/styles.css`, `assets/app.js` — styles and behaviour, including the enquiry form
- `supabase/schema.sql` — the `enquiries` table and its security policy
- `functions/api/media.js` — optional `GET /api/media?key=...` reader for the R2 bucket
- `wrangler.toml` — Cloudflare Pages config + R2 binding

## Enquiry form (Supabase)

The form in `index.html` (#contact) inserts a row into `public.enquiries` through the
Supabase REST API. It needs a Supabase project and two values:

1. Create a project at https://supabase.com/dashboard (the free plan is enough).
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it. This
   creates the table, gives the `anon` role INSERT on it, and adds a Row Level Security
   policy that lets the website only INSERT enquiries. The public key cannot read, edit
   or delete rows.
3. Open **Project Settings > API** (or **API Keys**) and copy:
   - the **Project URL**, like `https://abcd1234.supabase.co`
   - the **Publishable key** (`sb_publishable_...`), or the legacy **anon** key (`eyJ...`)
4. Put both in `assets/app.js`:

   ```js
   const SUPABASE_URL = 'https://abcd1234.supabase.co';
   const SUPABASE_KEY = 'sb_publishable_...';
   ```

Both values are safe to publish: security comes from the Row Level Security policy. Never
put the `service_role` or `sb_secret_...` key in the site.

Until both values are in place, the form shows the direct email address instead of sending.

Read enquiries in the Supabase dashboard: **Table Editor > enquiries** (or SQL Editor:
`select * from public.enquiries order by created_at desc;`).

The form has a hidden honeypot field (`company`) to drop bots.

## Local preview

```bash
python3 -m http.server 8123 --bind 127.0.0.1
# open http://127.0.0.1:8123/index.html
```

## Deploy

```bash
npx wrangler pages project create brand-bloom-labs
npx wrangler pages deploy . --project-name=brand-bloom-labs
```

## Founder photo

Drop the photograph at `assets/gaurav-kumar.jpg` (4:5 portrait). Until that file exists the
plate shows `assets/portrait-holder.svg`, a drawn achromatic placeholder with registration
marks and "portrait — pending" metadata — no broken image, no invented likeness. The real
photo simply covers the holder once it loads; nothing else needs changing.
