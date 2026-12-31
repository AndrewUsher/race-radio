import type { Beat } from "../activity/timeline";
export type Voice = "lead" | "bass" | "pad" | "kick" | "hat";
type Note = {
  voice: Voice;
  start: number;
  length: number;
  midi: number;
  level: number;
};
export type Score = ReturnType<typeof compose>;
export type Energy = "balanced" | "gentle" | "driving";
export function compose(beats: Beat[], energy: Energy = "balanced", durationSeconds = 60) {
  // Version the arrangement and distinguish equally paced runs of different lengths.
  const version = 2;
  let seed =
    Math.imul(version ^ beats[0].meters, 16777619) ^ beats[0].movingSeconds;
  for (const b of beats)
    for (const v of [b.progress, b.grade, b.effort, +b.rest])
      seed = Math.imul(seed ^ Math.round(v * 1000), 16777619);
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const motif = Array.from({ length: 8 }, () => Math.floor(random() * 5));
  const notes: Note[] = [];
  const chords = [
    [48, 52, 55],
    [45, 48, 52],
    [41, 45, 48],
    [43, 47, 50],
  ];
  let time = 0,
    bpm = 128,
    last = 67;
  const frames = beats.map((beat, i) => {
    const bar = Math.floor(i / 4),
      pulse = i % 4,
      final = bar === 31;
    if (!pulse)
      bpm = Math.round(
        (bpm +
          120 +
          (16 * beats.slice(i, i + 4).reduce((s, b) => s + b.effort, 0)) / 4) /
          2,
      );
    const targetTempo = bpm * (60 / durationSeconds);
    const step = 60 / (energy === "gentle" ? targetTempo * 0.9 : energy === "driving" ? targetTempo * 1.08 : targetTempo);
    const chord = chords[final ? 0 : bar % 4];
    const climb = beat.grade > 0.018,
      down = beat.grade < -0.018;
    const cue = final
      ? "Finish"
      : beat.rest
        ? "Breathing room"
        : climb
          ? "Climb"
          : down
            ? "Descent"
            : beat.effort > 0.65
              ? "Picking up"
              : "Steady rhythm";
    function add(
      voice: Voice,
      midi: number,
      span: number,
      level: number,
      delay = 0,
    ) {
      notes.push({
        voice,
        midi,
        start: time + step * delay,
        length: Math.min(span, 128 - i - delay) * step,
        level: level * (energy === "gentle" ? 0.78 : energy === "driving" ? 1.12 : 1),
      });
    }
    if (!pulse) {
      add("bass", chord[0] - 12, final ? 3.9 : 1.85, 0.21);
      if (climb || bar >= 8 || final)
        for (const n of chord) add("pad", n + 12, 3.97, climb ? 0.06 : 0.038);
    }
    if (final) {
      if (!pulse) add("lead", last < 65 ? 60 : 72, 3.9, 0.17);
    } else if (!beat.rest) {
      if (!pulse || pulse === 2 || beat.effort > 0.75)
        add("kick", 36, 0.68, 0.28);
      if (!beat.accent && bar > 1) add("hat", 0, 0.23, 0.055, 0.5);
      if (beat.cadence !== undefined && beat.cadence >= 165 && pulse % 2 === 1)
        add("hat", 0, 0.18, 0.045, 0.25);
      if (beat.effort > 0.65 && bar > 3) add("hat", 0, 0.15, 0.03, 0.75);
      if (pulse === 2) add("bass", chord[0] - 5, 1.35, 0.12);
      if (
        !pulse ||
        pulse === 2 ||
        (pulse === 1 && bar % 2 === 0) ||
        (pulse === 3 && beat.effort > 0.55)
      ) {
        const pool =
          pulse % 2
            ? [60, 62, 64, 67, 69, 72, 74, 76]
            : [
                ...chord,
                ...chord.map((n) => n + 12),
                ...chord.map((n) => n + 24),
                ...chord.map((n) => n + 36),
              ];
        const options = pool.filter(
          (n) => n >= 60 && n <= 79 && Math.abs(n - last) <= 7,
        );
        const target =
          61 +
          motif[(i + Math.floor(bar / 8) * 2) % 8] * 3 +
          (climb ? 5 : down ? -2 : 0);
        last = options.reduce((x, y) =>
          Math.abs(x - target) < Math.abs(y - target) ? x : y,
        );
        add("lead", last, pulse % 2 ? 0.88 : 1.32, down ? 0.085 : 0.15);
      }
    }
    const frame = { ...beat, cue, time };
    time += step;
    return frame;
  });
  return {
    frames,
    notes: notes.sort((a, b) => a.start - b.start),
    duration: time,
  };
}
