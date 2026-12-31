export type Point = { lat: number; lon: number; time: number; ele?: number; cadence?: number };
const invalid = "Choose a GPX track with timestamps from your running app.";
export async function read(file: File) {
  if (file.size > 5 * 1024 ** 2) throw Error("Choose a GPX file under 5 MiB.");
  let xml: string;
  try {
    xml = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
  } catch {
    throw Error("Could not read this file. Try a UTF-8 GPX export.");
  }
  return parse(xml);
}
function number(value: string | null | undefined) {
  return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value?.trim() ?? "")
    ? Number(value)
    : NaN;
}
function date(s: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s))
    return NaN;
  const day = new Date(s.slice(0, 10));
  return Number.isFinite(+day) && day.toISOString().startsWith(s.slice(0, 10))
    ? Date.parse(s)
    : NaN;
}
export function parse(xml: string) {
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(xml))
    throw Error("Unsafe XML declarations. Export a plain GPX file.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const root = doc.documentElement;
  const ns = root.namespaceURI;
  if (
    root.localName !== "gpx" ||
    (root.hasAttribute("version") &&
      !["1.0", "1.1"].includes(root.getAttribute("version")!)) ||
    doc.querySelector("parsererror") ||
    (ns && !/^http:\/\/www.topografix.com\/GPX\/1\/[01]$/.test(ns))
  )
    throw Error(invalid);
  function children(el: Element, name: string) {
    return Array.from(el.children).filter(
      (c) => c.namespaceURI === ns && c.localName === name,
    );
  }
  const segments: Point[][] = [];
  let skipped = 0,
    count = 0,
    invalidTimes = 0,
    invalidCoordinates = 0;
  for (const trk of children(root, "trk"))
    for (const seg of children(trk, "trkseg")) {
      let line: Point[] = [];
      for (const el of children(seg, "trkpt")) {
        if (++count > 50000)
          throw Error("Choose a shorter track with at most 50,000 points.");
        const lat = number(el.getAttribute("lat")),
          lon = number(el.getAttribute("lon"));
        const time = date(children(el, "time")[0]?.textContent?.trim() ?? "");
        const ele = number(children(el, "ele")[0]?.textContent);
        const cadenceNode = Array.from(el.getElementsByTagName("*")).find(
          (node) => node.localName === "cad",
        );
        const cadenceValue = number(cadenceNode?.textContent);
        if (!(
          Math.abs(lat) <= 90 &&
          Math.abs(lon) <= 180 &&
          Number.isFinite(time)
        )) {
          if (!Number.isFinite(time)) invalidTimes++;
          if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180))
            invalidCoordinates++;
          skipped++;
          line = [];
          continue;
        }
        if (!line.length) segments.push(line);
        line.push({
          lat,
          lon,
          time,
          ele: Number.isFinite(ele) && Math.abs(ele) < 10000 ? ele : undefined,
          cadence: Number.isFinite(cadenceValue) && cadenceValue >= 30 && cadenceValue <= 250 ? cadenceValue : undefined,
        });
      }
    }
  if (!segments.some((s) => s.length > 1)) {
    if (count === 0) throw Error("No track points found. Export a recorded GPX track.");
    if (invalidTimes) throw Error("Track points need valid timestamps with a time zone. Export a timed activity.");
    if (invalidCoordinates) throw Error("Track points contain invalid latitude or longitude values. Re-export the GPX file.");
    throw Error("The GPX track needs at least two usable points. Choose a longer recorded activity.");
  }
  // GPX files may contain multiple tracks. Process their segments in recording
  // order so a differently ordered track element does not look like time reversal.
  segments.sort((a, b) => a[0].time - b[0].time);
  return { segments, skipped };
}
