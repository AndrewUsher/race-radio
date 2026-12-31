import type { Point, parse } from "./parse";
const rad = Math.PI / 180;
function distance(a: Point, b: Point) {
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lon - b.lon) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function median(values: number[]) {
  return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
}
export type Step = Point & {
  segment: number;
  d: number;
  dt: number;
  speed: number;
  rest: boolean;
  gap: boolean;
};
export type Activity = ReturnType<typeof analyze>;
export function analyze({ segments, skipped }: ReturnType<typeof parse>) {
  const steps: Step[] = [];
  let segment = 0;
  for (const line of segments) {
    let first = true;
    for (const p of line) {
      const prev = steps.at(-1);
      const dt = prev ? (p.time - prev.time) / 1000 : 0;
      if (dt < 0)
        throw Error(
          "Track times run backwards. Export a single ordered activity.",
        );
      if (prev && !dt) {
        skipped++;
        continue;
      }
      const speed = prev ? distance(prev, p) / dt : 0;
      const gap = first || dt > 30 || speed > 12;
      if (gap) segment++;
      steps.push({
        ...p,
        segment,
        d: 0,
        dt,
        speed: gap ? 0 : speed,
        rest: gap,
        gap,
      });
      first = false;
    }
  }
  let moving = 0,
    d = 0,
    gain = 0,
    loss = 0,
    strongestClimb = 0,
    base: number | undefined,
    heights = 0;
  let slowEnd = 0;
  const elevations = steps.map((p) => p.ele);
  for (let i = 0; i < steps.length; i++) {
    const p = steps[i];
    if (i >= slowEnd && !p.gap && p.speed < 0.5 && !p.rest) {
      let end = i,
        total = 0;
      while (end < steps.length && !steps[end].gap && steps[end].speed < 0.5)
        total += steps[end++].dt;
      slowEnd = end;
      if (total >= 10) for (let j = i; j < end; j++) steps[j].rest = true;
    }
    if (!p.rest) {
      moving += p.dt;
      d += p.speed * p.dt;
    }
    p.d = d;
    if (p.gap || p.ele === undefined) base = undefined;
    if (p.ele !== undefined) {
      heights++;
      const radius = Math.min(2, i, steps.length - i - 1);
      const local = elevations
        .slice(i - radius, i + radius + 1)
        .filter(
          (v, j): v is number =>
            v !== undefined && steps[i - radius + j].segment === p.segment,
        );
      if (local.length % 2) p.ele = median(local);
      if (base === undefined || p.ele < base) base = p.ele;
      if (p.ele - base >= 3) {
        gain += p.ele - base;
        strongestClimb = Math.max(strongestClimb, p.ele - base);
        base = p.ele;
      } else if (base - p.ele >= 3) {
        loss += base - p.ele;
        base = p.ele;
      }
    }
  }
  if (!d || !moving)
    throw Error("No moving section found. Choose a longer timed run.");
  return {
    steps,
    d,
    moving,
    elapsed: (steps.at(-1)!.time - steps[0].time) / 1000,
    pace: (moving * 1000) / d,
    gain: heights >= steps.length * 0.8 ? gain : undefined,
    loss: heights >= steps.length * 0.8 ? loss : undefined,
    strongestClimb:
      heights >= steps.length * 0.8 ? strongestClimb : undefined,
    skipped,
    breaks: segment - 1,
  };
}
