import { median, type Activity } from "./run";
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export type Beat = ReturnType<typeof timeline>[number];
export function timeline({ steps, d, moving }: Activity) {
  let rest = 0;
  const weights = steps.map((p, i) => {
    if (!i || !p.rest) return p.dt;
    if (i > 1 && steps[i - 1].rest && !p.gap) return 0;
    let duration = p.dt;
    for (let j = i + 1; j < steps.length && steps[j].rest && !steps[j].gap; j++)
      duration += steps[j].dt;
    const w = Math.min(duration, 5);
    rest += w;
    return w;
  });
  const scale = rest ? Math.min(1, (moving * 0.15) / (0.85 * rest)) : 1;
  let sum = 0;
  const ends = weights.map((w, i) => (sum += steps[i].rest ? w * scale : w));
  const speeds = steps
    .filter((p) => !p.rest)
    .map((p) => p.speed)
    .sort((a, b) => a - b);
  const lo = speeds[Math.floor(speeds.length * 0.1)],
    hi = speeds[Math.floor(speeds.length * 0.9)];
  let j = 1,
    lower = 0;
  return Array.from({ length: 128 }, (_, i) => {
    const target = (sum * i) / 127;
    let accent = false;
    while (j < steps.length - 1 && ends[j] < target) {
      accent ||= steps[j].rest;
      j++;
    }
    const p = steps[j],
      a = steps[j - 1];
    const ratio = p.rest
      ? 0
      : clamp((target - ends[j - 1]) / (ends[j] - ends[j - 1] || 1));
    const distance = a.d + ratio * (p.d - a.d);
    while (
      lower < j - 1 &&
      (steps[lower].segment !== p.segment || p.d - steps[lower + 1].d >= 50)
    )
      lower++;
    const start = steps[lower];
    const grade =
      p.ele === undefined || start.ele === undefined || p.gap
        ? 0
        : (p.ele - start.ele) / Math.max(50, p.d - start.d);
    const local = [p.speed];
    for (const dir of [-1, 1])
      for (
        let k = j + dir;
        steps[k] &&
        Math.abs(steps[k].time - p.time) <= 5000 &&
        steps[k].segment === p.segment;
        k += dir
      )
        if (!steps[k].rest) local.push(steps[k].speed);
    return {
      index: i === 127 ? steps.length - 1 : j - 1 + ratio,
      meters: Math.round(d),
      movingSeconds: Math.round(moving),
      progress: i === 127 ? 1 : distance / d,
      rest: p.rest,
      accent,
      grade: Math.max(-0.12, Math.min(0.12, grade)),
      effort: hi - lo < 0.15 ? 0.5 : clamp((median(local) - lo) / (hi - lo)),
      ...(p.cadence === undefined ? {} : { cadence: p.cadence }),
    };
  });
}
