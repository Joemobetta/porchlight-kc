# Porchlight USA — porchlight-kc

Static site source for Porchlight USA (https://porchlight.fun), deployed as the Cloudflare Pages project `porchlight-kc`.

- Production branch: `main`
- Live site: https://porchlight.fun (Pages: https://porchlight-kc.pages.dev/)
- App: `index.html` — single-page app (feed, market, neighbors, messenger, admin, auth client)
- Pages worker: `_worker.js` — on-demand `/town/<state>/<city>` pages
- Static pages: `neighborhoods/`, `business-categories/`, `town/missouri/`
- Data: `us-towns.json`, `us-zips.json`, `sitemap.xml`

## Notes

- The API Worker (`porchlight-kc-api`) is a separate Cloudflare Worker. Its source is not in this repo because it contains an embedded fallback signing secret.
- The Supabase value in `index.html` is the public publishable (anon) key that the live site already serves to every browser. No other keys or secrets are stored in this repo.
