import { useMemo, type Ref } from "react";
import type { Activity } from "./activity/run";
import { clock } from "./Player";
export function project({ steps, d }: Activity) {
  const xs: number[] = [],
    ys: number[] = [],
    heights: number[] = [];
  let lon = 0;
  const factor = Math.max(
    0.00001,
    Math.cos(
      ((steps.reduce((s, p) => s + p.lat, 0) / steps.length) * Math.PI) / 180,
    ),
  );
  steps.forEach((p, i) => {
    if (i) lon += ((p.lon - steps[i - 1].lon + 540) % 360) - 180;
    xs.push(lon * factor);
    ys.push(-p.lat);
    if (p.ele !== undefined) heights.push(p.ele);
  });
  const minX = Math.min(...xs),
    minY = Math.min(...ys),
    minH = Math.min(...heights);
  const w = Math.max(...xs) - minX,
    h = Math.max(...ys) - minY;
  const scale = Math.min(510 / (w || 1e-12), 310 / (h || 1e-12));
  const range = Math.max(...heights) - minH;
  const stride = Math.ceil(steps.length / 1500);
  let path = "",
    profile = "";
  const points = steps.map((p, i) => {
    const x = 280 + (xs[i] - minX - w / 2) * scale,
      y = 180 + (ys[i] - minY - h / 2) * scale;
    const u = 20 + (520 * p.d) / d,
      v =
        p.ele === undefined
          ? null
          : 77 - (60 * (p.ele - minH)) / Math.max(1, range);
    const end = steps[i + 1]?.segment !== p.segment;
    if (i % stride === 0 || p.gap || end)
      path += (p.gap ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2);
    const move = p.gap || steps[i - 1]?.ele === undefined;
    if (
      v !== null &&
      (i % stride === 0 || move || end || steps[i + 1]?.ele === undefined)
    )
      profile += (move ? "M" : "L") + u.toFixed(1) + " " + v.toFixed(1);
    return { x, y, u, v };
  });
  return { points, path, profile };
}
export type Units = "metric" | "imperial";
export function stats(run: Activity, units: Units = "imperial") {
  const distance = units === "metric" ? run.d / 1000 : run.d / 1609.344;
  const pace = units === "metric" ? run.pace : run.pace * 1.609344;
  const elevation = (meters: number) =>
    `${Math.round(units === "metric" ? meters : meters * 3.28084)} ${units === "metric" ? "m" : "ft"}`;
  return [
    ["Distance", distance.toFixed(2) + (units === "metric" ? " km" : " mi")],
    ["Elapsed", clock(run.elapsed)],
    [
      "Moving pace",
      clock(Math.round(pace)) + (units === "metric" ? "/km" : "/mi"),
    ],
    ["Ascent", run.gain === undefined ? "—" : elevation(run.gain)],
    ["Descent", run.loss === undefined ? "—" : elevation(run.loss)],
    [
      "Strongest climb",
      run.strongestClimb === undefined ? "—" : elevation(run.strongestClimb),
    ],
  ];
}
export function Artwork({
  run,
  marker,
  height,
}: {
  run: Activity;
  marker?: Ref<SVGCircleElement>;
  height?: Ref<SVGCircleElement>;
}) {
  const { path, profile, points } = useMemo(() => project(run), [run]);
  return (
    <div className="art">
      <svg
        viewBox="0 0 560 360"
        role="img"
        aria-label="Your route, with recording gaps left open"
      >
        <path
          d={path}
          stroke="#ff754f"
          fill="none"
          strokeWidth="5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          ref={marker}
          cx={points[0].x}
          cy={points[0].y}
          r="8"
          fill="white"
          stroke="black"
          strokeWidth="3"
        />
      </svg>
      {profile ? (
        <svg
          viewBox="0 0 560 96"
          role="img"
          aria-label="Elevation over distance"
        >
          <path d={profile} stroke="#dddace" strokeWidth="2" fill="none" />
          <circle ref={height} r="6" fill="#ff754f" />
        </svg>
      ) : (
        <div>Elevation unavailable</div>
      )}
    </div>
  );
}
