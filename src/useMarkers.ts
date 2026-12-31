import { useMemo, useRef, useCallback, useEffect } from "react";
import type { Track } from "./main";
import { project } from "./Artwork";
export function useMarkers({ run, score }: Track) {
  const marker = useRef<SVGCircleElement>(null),
    height = useRef<SVGCircleElement>(null),
    cue = useRef<HTMLElement>(null);
  const { points } = useMemo(() => project(run), [run]);
  const update = useCallback(
    (time: number) => {
      const frames = score.frames;
      let i = 0,
        end = frames.length;
      while (i + 1 < end) {
        const mid = (i + end) >> 1;
        if (frames[mid].time <= time) i = mid;
        else end = mid;
      }
      const a = frames[i],
        b = frames[i + 1];
      if (cue.current && cue.current.textContent !== a.cue)
        cue.current.textContent = a.cue;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let index = a.index;
      if (
        b &&
        !a.rest &&
        run.steps[Math.floor(a.index)].segment ===
          run.steps[Math.floor(b.index)].segment
      )
        index += ((b.index - index) * (time - a.time)) / (b.time - a.time);
      if (reduced) {
        const stride = Math.max(1, Math.floor(points.length / 10));
        index = Math.min(points.length - 1, Math.floor(index / stride) * stride);
      }
      const p = points[Math.floor(index)],
        q = points[Math.ceil(index)];
      const ratio = index % 1;
      function move(
        circle: SVGCircleElement | null,
        x: number,
        y: number | null,
      ) {
        if (!circle) return;
        circle.setAttribute(
          "visibility",
          y === null ? "hidden" : "visible",
        );
        circle.setAttribute("cx", String(x));
        circle.setAttribute("cy", String(y ?? 0));
      }
      move(
        marker.current,
        p.x + (q.x - p.x) * ratio,
        p.y + (q.y - p.y) * ratio,
      );
      move(
        height.current,
        p.u + (q.u - p.u) * ratio,
        p.v === null || q.v === null ? null : p.v + (q.v - p.v) * ratio,
      );
    },
    [run, score, points],
  );
  useEffect(() => update(0), [update]);
  return { marker, height, cue, update };
}
