# Portfolio traffic

This Worker serves a read-only dashboard and records aggregate counts for the portfolio at https://kingsleyszeto.me. The separate BaySim app is outside its scope.

## Private bookmark

The URL uses the form `https://<worker-host>/#<DASHBOARD_KEY>`. Treat the full bookmark as a password. The browser sends the key only to the same origin's stats endpoint in an Authorization header. The dashboard shell and collection address are public. Never put the key in the React app, its environment variables, Git, screenshots, or a query string. Anyone who has the full link can read the report.

## Local development

Run these commands in this directory with Node 22 or later.

```sh
npm ci
npm test
# Only when creating a new key. This refuses to overwrite an existing file.
node -e "require('node:fs').writeFileSync('.dev.vars', 'DASHBOARD_KEY=' + require('node:crypto').randomBytes(32).toString('hex') + '\\n', {flag:'wx',mode:0o600})"
npm run dev
```

Use the local address printed by Wrangler with the same fragment format. Local data lives in .wrangler and is separate from deployed counts. To simulate a visitor locally, run the following in a second terminal.

```sh
curl -X POST -H 'Origin: https://kingsleyszeto.me' -A 'Mozilla/5.0' 'http://127.0.0.1:8787/view?source=ChatGPT&gap=30'
```

## Publish

1. Run `npx wrangler login --scopes account:read user:read workers_scripts:write` and sign in to the intended account.
2. Run `npm run deploy -- --secrets-file .dev.vars`. The SQLite Durable Object is provisioned with the Worker. For key rotation, replace the local key with a fresh 32-byte random hex value, deploy again with the secrets file and replace the bookmark.
3. Set `REACT_APP_TRAFFIC_ORIGIN` in the portfolio's .env.production to the public HTTPS Worker origin without a trailing slash or fragment. Build the portfolio from the repository root with `npm run build`. Check that the bundle contains the Worker origin and no private key.
4. Publish only portfolio files on gh-pages, preserving the existing inmybackyard tree. The root npm deploy script replaces the published root and can remove BaySim.

## Counting

- One request per document load. Opt-outs via Global Privacy Control and Do Not Track suppress it. Browser storage holds only the last UTC day. The request includes the gap in days (capped at 30), plus a known source label or fallback. No raw referrer URLs or visitor identifiers are sent by the tracker.
- Count the first view per browser in a window by comparing its previous visit day with the start of that window. Storage-blocked views are excluded from visitor estimates. Clearing storage, simultaneous tabs, multiple devices, incorrect clocks and blocked requests can affect the estimate.
- Only daily counters are stored. Older counters are pruned on writes, keeping the latest 30 UTC days. Country is approximate. Requests with a recognized bot user agent are counted separately. AI referrals are ordinary views from known AI sites.
- A public write endpoint cannot verify that traffic is genuine. Origin checking blocks casual cross-site browser use. Scripts can spoof headers. Crawlers that do not execute JavaScript are missing. There is no historical backfill.
