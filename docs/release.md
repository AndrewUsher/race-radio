# Manual release

Build a frozen install, then run lint, test, build and e2e as in README. Preview dist with pnpm preview. It mirrors vercel.json headers and blocks indexing. Check the root and refresh, /social.png (1200×630), /radio.svg and /notices.txt. Inspect response headers for CSP, no referrer and no cookies.

Do not connect Git auto-deploy. Verify Vercel Hobby eligibility for personal noncommercial use, current quotas and ownership before release. Vercel treats the first deployment as production even without --prod. Use local preview for first qualification. Do not upload a new project before release authorization. See https://vercel.com/docs/deployments/environments#first-deployment.

For a production candidate set PUBLIC_ORIGIN to the approved HTTPS origin without trailing slash and PUBLIC_RELEASE=1 during build. Vercel production also requires PUBLIC_ORIGIN. Verify production head and absolute URLs locally. Retain immutable revision, dist and previous deployment ID. After sign-off use the CLI to publish the approved production build only. Verify metadata, headers, example playback, exports, consent reset and recovery in incognito on desktop and phones. Monitor again next day.

If audio fails or data leaks halt traffic. Restore the previous verified deployment via Vercel instant rollback, or disable access to the first deployment through deployment protection or removal. Verify the restored revision or inaccessible URL in incognito. Never expose a broken build for diagnosis.

## Production verification

Run SMOKE_ORIGIN=https://your-approved-host.example pnpm e2e release.spec.ts against the published root, substituting the exact HTTPS origin. Repeat after rollback. Separately test physical devices and inspect downloaded artifacts. Report aggregate feedback without GPS data. GitHub issues identify accounts, so use opt-in anonymous live feedback if attribution is unwanted.

| Evidence | Status |
| --- | --- |
| Phone trials and VoiceOver | Pending |
| Five listening sessions | Pending |
| Owner release authorization and verified domain | Pending |
| Revision, public URL, rollback owner and target | Pending |
| Production checks and next-day availability | Pending |

## Local rehearsal

Frozen install, lint, type check and production build passed locally. Eleven unit tests passed. The profiled Playwright run passed 22 tests, skipping three hosted checks and two redundant PCM analyses. All three separate release smoke tests passed against a loopback production build with the configured headers and a self-signed test certificate. This checks the client and release script, not public TLS, Vercel configuration or production availability. Hosted CI remains unrun.
