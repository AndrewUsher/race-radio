export function wav(buffer: AudioBuffer) {
  const { numberOfChannels: n, sampleRate: rate, length } = buffer;
  const bytes = n * length * 2;
  const data = new DataView(new ArrayBuffer(44 + bytes));
  function tag(i: number, text: string) {
    for (const c of text) data.setUint8(i++, c.charCodeAt(0));
  }
  tag(0, "RIFF");
  data.setUint32(4, 36 + bytes, true);
  tag(8, "WAVEfmt ");
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, n, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * n * 2, true);
  data.setUint16(32, n * 2, true);
  data.setUint16(34, 16, true);
  tag(36, "data");
  data.setUint32(40, bytes, true);
  for (let c = 0; c < n; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 0; i < length; i++)
      data.setInt16(
        44 + 2 * (i * n + c),
        Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768))),
        true,
      );
  }
  return new Blob([data.buffer], { type: "audio/wav" });
}
export async function wavCancellable(
  buffer: AudioBuffer,
  signal: AbortSignal,
  progress: (value: number) => void,
) {
  const { numberOfChannels: n, sampleRate: rate, length } = buffer;
  const bytes = n * length * 2;
  const header = new DataView(new ArrayBuffer(44));
  const tag = (i: number, text: string) => {
    for (const c of text) header.setUint8(i++, c.charCodeAt(0));
  };
  tag(0, "RIFF"); header.setUint32(4, 36 + bytes, true); tag(8, "WAVEfmt ");
  header.setUint32(16, 16, true); header.setUint16(20, 1, true);
  header.setUint16(22, n, true); header.setUint32(24, rate, true);
  header.setUint32(28, rate * n * 2, true); header.setUint16(32, n * 2, true);
  header.setUint16(34, 16, true); tag(36, "data"); header.setUint32(40, bytes, true);
  const parts: BlobPart[] = [header.buffer];
  const chunk = 32768;
  for (let start = 0; start < length; start += chunk) {
    if (signal.aborted) throw new DOMException("Export cancelled", "AbortError");
    const end = Math.min(length, start + chunk);
    const samplesOut = new DataView(new ArrayBuffer((end - start) * n * 2));
    for (let c = 0; c < n; c++) {
      const samples = buffer.getChannelData(c);
      for (let i = start; i < end; i++) samplesOut.setInt16(
        2 * ((i - start) * n + c),
        Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768))), true,
      );
    }
    parts.push(samplesOut.buffer);
    progress(end / length);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  return new Blob(parts, { type: "audio/wav" });
}
