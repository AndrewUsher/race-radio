# Race Radio
Every run has a soundtrack.

Use current Node 24 LTS and pnpm 12.25.1. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Before committing run `pnpm lint && pnpm test && pnpm build`, then `pnpm exec playwright install` and `pnpm e2e`. Inspect built output with `pnpm preview`.

Use Conventional Commits and synthetic fixtures only.

## How a run becomes a track

The app reads a UTF-8 GPX file of up to 5 MiB and 50,000 track points. Use timestamped tracks with explicit time zones. Segment boundaries, gaps over 30 seconds and implausible jumps are excluded from moving distance. Moving pace is an estimate. Missing elevation leaves the musical slope neutral.

The activity pipeline produces 128 beats. Seeded phrases use speed, grade, progress, duration and distance, excluding absolute dates and coordinates. A shared stereo PCM buffer drives Web Audio playback and WAV encoding. The audio clock controls both SVG markers. The poster defaults to score bars and only receives a route after per-run consent.

## Verification and release

- [Prototype measurements](docs/spike.md) and [device protocol](docs/devices.md)
- [Listening protocol](docs/listening.md) and [privacy review](docs/privacy.md)
- [Release and rollback](docs/release.md)
- [MVP tracker](https://github.com/AndrewUsher/race-radio/issues/1)

Run `PROFILE=1 pnpm e2e --workers=2` to include touch viewport and large-file trials. Production smoke tests require SMOKE_ORIGIN. Browser automation does not certify real phones, speaker output or listener preference.
