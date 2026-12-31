# Device qualification

Run PROFILE=1 pnpm e2e profile --project=chromium after the build. Local Mac, Chromium 161, 390 × 844 touch viewport, unthrottled localhost. Five fresh contexts reached a moving audio clock in 1277, 999, 1007, 967 and 987 ms. Three synthetic 50,000-point imports reached results in 1344, 1290 and 1320 ms. Measured 61, 60 and 60 frames/s across 60 consecutive callbacks. Both exports and reset succeeded each cycle. These measurements cannot establish audibility, mobile memory, sustained frame rate or cellular performance.

## Required before release

For each of physical iOS Safari and Android Chrome, record phone, OS, browser, candidate revision, date and 4G conditions. Use five cold launches with the park sample and time to audible music. Require four under 30 s, typical rendering under 5 s. Run three large-file cycles including WAV/PNG save and opening in Files, inspect memory across resets, listen after interruptions, rotate, lock and resume. Fail on crash, leaked buffers or sustained <30 fps. Check VoiceOver navigation, names, focus after reset, reduced motion, contrast, zoom and no per-frame announcements. Record aggregate measurements only.

| Platform | Five cold times | Stress and memory | Interruptions, export and accessibility |
| --- | --- | --- | --- |
| iOS Safari | Pending | Pending | Pending |
| Android Chrome | Pending | Pending | Pending |

## Integrated build rerun

Same Mac and touch viewport, local production bundle, two Playwright workers. Times in milliseconds. The cold measurement ends at first clock movement. Stress measures import to visible distance. Each stress cycle includes both downloads and reset.

| Desktop engine | Five cold launches | Three 50k imports | Frames/s |
| --- | --- | --- | --- |
| Chromium | 1317, 995, 991, 1047, 995 | 1352, 1339, 1289 | 61, 60, 61 |
| WebKit | 1066, 986, 1017, 997, 1012 | 844, 1225, 1145 | 61, 61, 60 |
| Firefox | 1801, 1187, 2985, 1646, 1110 | 1422, 1392, 1259 | 122, 122, 120 |

One earlier Firefox download reported NS_ERROR_FAILURE. It did not recur in three consecutive isolated journey reruns or the integrated reruns. Cause unconfirmed. Include repeat downloads in release verification.
