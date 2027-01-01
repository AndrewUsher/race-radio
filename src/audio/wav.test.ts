import { expect, test } from "vitest";
import { wav } from "./wav";
test("channel order, saturation and sample fidelity", async () => {
  const buffer = {
    length: 3,
    sampleRate: 44100,
    numberOfChannels: 2,
    getChannelData: (c: number) => (c ? [1, -1, 0.125] : [0, 0.5, -2]),
  } as unknown as AudioBuffer;
  const view = new DataView(await wav(buffer).arrayBuffer());
  expect(
    Array.from({ length: 6 }, (_, i) => view.getInt16(44 + 2 * i, true)),
  ).toEqual([0, 32767, 16384, -32768, -32768, 4096]);
});

test("writes a valid mono PCM WAV header", async () => {
  const buffer = {
    length: 1,
    sampleRate: 22050,
    numberOfChannels: 1,
    getChannelData: () => [0],
  } as unknown as AudioBuffer;
  const view = new DataView(await wav(buffer).arrayBuffer());
  expect(String.fromCharCode(...Array.from({ length: 4 }, (_, i) => view.getUint8(i)))).toBe("RIFF");
  expect(view.getUint16(22, true)).toBe(1);
  expect(view.getUint32(24, true)).toBe(22050);
});
