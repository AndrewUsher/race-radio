# Browser compatibility

Race Radio is a static browser app. Use a current desktop Chrome, Firefox, or Safari, or current iOS Safari and Android Chrome. The app needs file input, XML `DOMParser`, Web Audio `AudioContext`, `AudioBuffer`, canvas PNG export, and Blob downloads. Audio playback starts only after a user gesture.

If playback is unavailable, update the browser, allow audio output, and press Play again. If a download does not appear, check the browser's download controls; on iOS, use Share and Save to Files. Closing or backgrounding the page pauses playback so it can resume from the displayed position.

GPX parsing, composition, and rendering happen in the page. Large tracks and WAV exports need temporary memory; use a shorter activity if the browser reports an allocation error. The sample run is available from the landing page when a local file is not handy.

Automated Chromium, Firefox, and WebKit checks cover synthetic browser journeys. They do not establish support on every OS version, real phone memory behavior, speaker audibility, or the behavior of third-party download managers. See the [device qualification protocol](devices.md) for physical phone checks.
