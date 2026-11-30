# Deployment and zero-cost operation

Current workflow: GitHub Desktop → GitHub → Netlify native build. Keep `main` as production and use `develop` for frequent development pushes. In Netlify project settings, enable branch deploys for develop under Continuous deployment / Branches and deploy contexts. Typical URL: https://develop--progpowerusa.netlify.app/ (confirm in dashboard). Netlify config uses Node 24, `npm run build`, and `public` output. Build command must not be `npm run dev`.

Do not merge to main until satisfied; production deployments consume credits under current Netlify credit plans, branch deploys do not consume production deployment credits (requests/bandwidth still count; verify account usage). No DNS edits yet. No Blobs/functions in this release. Use local testing to avoid usage. Protect source repository and keep private credentials outside Git.

Before launch verify `site.js` canonical hostname and approved content, then enable `launchReady` and production-scoped `SITE_INDEXABLE=true`. Netlify preview contexts have explicit false values. Check real HTTP response headers, robots, sitemap, canonical and legacy redirect behavior. Domain ownership, DNS records, analytics history and handover documentation remain to be verified. Recovery: keep organization-controlled account recovery, MFA and a password-manager vault; never store secrets in these docs.
