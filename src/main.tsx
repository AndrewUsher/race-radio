import { createRoot } from "react-dom/client";
import { useState } from "react";
function Sketch() {
  const [points, set] = useState<Element[]>([]);
  const [seconds, tick] = useState(0);
  async function play() {
    const ctx = new AudioContext();
    await ctx.resume();
    const duration = 12;
    const off = new OfflineAudioContext(2, 44100 * duration, 44100);
    const coord = (p: Element, k: string) => Number(p.getAttribute(k));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const speed =
        (Math.hypot(
          coord(b, "lat") - coord(a, "lat"),
          coord(b, "lon") - coord(a, "lon"),
        ) *
          111000) /
        10;
      const span = duration / (points.length - 1);
      for (let t = (i - 1) * span; t < i * span; t += speed > 3 ? 0.25 : 0.5) {
        const o = off.createOscillator(),
          g = off.createGain();
        o.frequency.value =
          Number(b.querySelector("ele")?.textContent) > 0 ? 330 : 220;
        g.gain
          .setValueAtTime(0.1, t)
          .exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g).connect(off.destination);
        o.start(t);
        o.stop(t + 0.23);
      }
    }
    const s = ctx.createBufferSource();
    s.buffer = await off.startRendering();
    s.connect(ctx.destination);
    s.start();
    const start = ctx.currentTime;
    function frame() {
      const time = ctx.currentTime - start;
      tick(time);
      if (time < duration) requestAnimationFrame(frame);
      else void ctx.close();
    }
    frame();
  }
  return (
    <>
      <input
        type="file"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const pts = Array.from(
            new DOMParser()
              .parseFromString(await file.text(), "text/xml")
              .querySelectorAll("trkpt"),
          );
          if (pts.length < 2 || pts.some((p) => !p.querySelector("time")))
            return alert("Choose a timed track");
          set(pts);
        }}
      />
      <button disabled={!points.length} onClick={play}>
        Play
      </button>
      <svg>
        <path d="M10 120H110V20" stroke="black" fill="none" />
        <circle
          r="5"
          cx={10 + (Math.min(seconds, 6) * 100) / 6}
          cy={120 - (Math.max(0, seconds - 6) * 100) / 6}
        />
      </svg>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Sketch />);
