# PulseAPI public portfolio status report

Apply this update after the Live Monitoring update. It adds a read-only public status report to the existing React application. Local development remains the normal full-stack interface. Nothing is deployed automatically by extracting this archive.

## Publish measured data

With the existing independent probe and API running locally, from your existing project root:

```powershell
cd "$HOME\PulseAPI"
node --test scripts/export-public-snapshot.test.mjs
node scripts/export-public-snapshot.mjs
```

The exporter reads the local analytics API for the independent monitor. A real check from the past 24 hours is required. It writes client/public/status-snapshot.json with dates, counts, aggregated latency and incident statistics only. It deliberately excludes URLs, credentials, monitor names, error text and unrelated fields. It does not write any fabricated metrics. Review the generated JSON before committing; it will become public.

Optionally verify the public static build using a separate terminal:

```powershell
cd "$HOME\PulseAPI"
$env:VITE_PUBLIC_SNAPSHOT = "true"
npm --prefix client run build
npm --prefix client run preview
```

After testing, Ctrl+C then clear the temporary variable to restore local app behavior:

```powershell
Remove-Item Env:VITE_PUBLIC_SNAPSHOT
```

## GitHub Pages setup

This is for a noncommercial portfolio demonstration, not a commercial hosted monitoring service. Your existing GitHub repository must be public to use Pages on GitHub Free. Before making anything public, review staged files and ensure no .env files or credentials are present.

On your GitHub repository, go to Settings → Pages → Build and deployment → Source → GitHub Actions. Commit the changes, including your reviewed exported JSON:

```powershell
git add .github/workflows/pages.yml .github/workflows/ci.yml client/src/main.tsx client/src/pages/PublicStatus.tsx client/vite.config.ts client/index.html scripts/export-public-snapshot.mjs scripts/export-public-snapshot.test.mjs client/public/status-snapshot.json PUBLIC_STATUS_DEPLOYMENT.md
git status
git commit -m "feat: publish real-data public status report"
git push origin main
```

Open the Actions tab → Publish PulseAPI status report. If it did not start, click Run workflow for main. When successful, the deployment job provides the exact Pages URL. For a public repository named PulseAPI under CS-StudentShan, the expected URL is https://cs-studentshan.github.io/PulseAPI/ (not verified until deployed).

To refresh captured data, run node scripts/export-public-snapshot.mjs again, review and commit the new snapshot; the workflow republishes when it changes. A visitor does not need your laptop or database to load the captured report. It is NOT a live cloud API: measurements remain as-of the most recent published snapshot.

## Design and testing

- Public view shows capture time, reporting intervals with 24h/7d/30d controls, recorded check count, observed uptime, latency, incident KPIs and a CSV export.
- No public login, private database or admin token is exposed.
- Local controlled-outage history may be present. The public page explicitly identifies the data as historical.
- Three exporter tests passed: field allowlisting, invalid data rejection and no fabricated measurements when history is empty. Public TSX and configuration syntax transforms passed.
- Full Vite build and actual GitHub Pages deployment still require your local/GitHub environment. The locked npm dependencies were unavailable here.
- No actual monitoring data is bundled: export it from your own running instance.

## Continuous cloud monitoring (separate milestone)

The intended full deployment still requires an eligible hosting environment for the API with an HTTPS URL, and a separately running probe process, using a dedicated demonstration database. GitHub Pages only hosts static pages; it does not run the Express API or the monitoring process. Do not treat a static snapshot as proof of 24/7 service monitoring. Keep the public demo read-only and never publish the database connection string or local administrator key.
