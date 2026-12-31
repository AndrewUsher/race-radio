# Vercel deployments

Build a frozen install, then run lint, test, build and e2e as in README. Preview dist with pnpm preview. It mirrors vercel.json headers and blocks indexing. Check the root and refresh, /social.png (1200×630), /radio.svg and /notices.txt. Inspect response headers for CSP, no referrer and no cookies.

Vercel builds pushes to `main` from `AndrewUsher/race-radio` and publishes successful production builds at https://race-radio.vercel.app. Use a branch for preview deployments. Check CI before merging because the Git integration runs independently of GitHub Actions.

Keep `PUBLIC_ORIGIN=https://race-radio.vercel.app` in the Vercel production environment. For a local production check, run `PUBLIC_ORIGIN=https://race-radio.vercel.app PUBLIC_RELEASE=1 pnpm build`. Verify metadata and absolute URLs. Record the previous production deployment ID for rollback.

If audio fails or data leaks halt traffic. Restore the previous verified deployment via Vercel instant rollback, or disable access to the first deployment through deployment protection or removal. Verify the restored revision or inaccessible URL in incognito. Never expose a broken build for diagnosis.

## Production verification

Run `SMOKE_ORIGIN=https://race-radio.vercel.app pnpm e2e release.spec.ts` against the published root. Repeat after rollback. Separately test physical devices and inspect downloaded artifacts. Report aggregate feedback without GPS data. GitHub issues identify accounts, so use opt-in anonymous live feedback if attribution is unwanted.

| Evidence | Status |
| --- | --- |
| Phone trials and VoiceOver | Pending |
| Five listening sessions | Pending |
| Owner release authorization and verified domain | Pending |
| Revision, public URL, rollback owner and target | Pending |
| Production checks and next-day availability | Pending |

## Local rehearsal

Frozen install, lint, type check and production build passed locally. Eleven unit tests passed. The profiled Playwright run passed 22 tests, skipping three hosted checks and two redundant PCM analyses. All three separate release smoke tests passed against a loopback production build with the configured headers and a self-signed test certificate. This checks the client and release script, not public TLS, Vercel configuration or production availability. Hosted CI remains unrun.
