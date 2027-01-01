import type { Score } from "./score";
const rate = 44100,
  tau = 2 * Math.PI;
export async function render(
  score: Score,
  current = () => true,
  progress: (value: number) => void = () => {},
) {
  const buffer = new AudioBuffer({
    length: Math.ceil(score.duration * rate),
    sampleRate: rate,
    numberOfChannels: 2,
  });
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  let seed = 7,
    next = performance.now() + 16;
  let renderedNotes = 0,
    lastProgress = 0;
  for (const { voice, start, length, midi, level } of score.notes) {
    if (performance.now() > next) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (!current()) throw Error("Cancelled");
      next = performance.now() + 16;
      const nextProgress = renderedNotes / Math.max(1, score.notes.length);
      if (nextProgress - lastProgress >= 0.05) {
        lastProgress = nextProgress;
        progress(nextProgress);
      }
    }
    const offset = Math.round(start * rate),
      freq = 440 * 2 ** ((midi - 69) / 12);
    const pan =
      voice === "pad" ? ((midi % 3) - 1) * 0.33 : voice === "lead" ? 0.12 : 0;
    let previous = 0;
    for (let j = 0; j < length * rate && offset + j < left.length; j++) {
      const t = j / rate,
        x = t * tau * freq;
      let v = 0;
      switch (voice) {
        case "kick":
          v =
            Math.sin(tau * (51 * t + 2.3 * (1 - Math.exp(-42 * t)))) *
            Math.exp(-15 * t);
          break;
        case "hat": {
          const noise =
            (seed = (Math.imul(1664525, seed) + 1013904223) | 0) / 2147483648;
          v = (noise - previous) * Math.exp(-42 * t);
          previous = noise;
          break;
        }
        case "lead":
          v =
            (Math.sin(x + 0.62 * Math.sin(2 * x) * Math.exp(-9 * t)) +
              0.12 * Math.sin(2 * x)) *
            Math.exp(-3 * t);
          break;
        case "pad":
          v =
            (Math.sin(x) + Math.sin(x * 1.003)) *
            0.5 *
            Math.sin((Math.PI * t) / length);
          break;
        case "bass":
          v = (Math.sin(x) + 0.27 * Math.sin(2 * x)) * Math.exp(-1.5 * t);
      }
      v *= level * Math.min(1, t * 250, (length - t) * 24);
      left[offset + j] += v * (1 - pan);
      right[offset + j] += v * (1 + pan);
    }
    renderedNotes++;
  }
  for (const channel of [left, right])
    for (let i = 0; i < channel.length; i++)
      channel[i] = 0.89 * Math.tanh(channel[i] * 1.65);
  progress(1);
  return buffer;
}
