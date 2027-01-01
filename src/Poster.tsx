import { Download } from "lucide-react";
import { useDownload } from "./Save";
import { useRef, useState, useLayoutEffect, useMemo } from "react";
import type { Track } from "./main";
import { project, stats, type Units } from "./Artwork";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
const palettes = {
  sunset: { ink: "#191915", paper: "#f6f4eb", accent: "#ff6138" },
  ocean: { ink: "#102b3a", paper: "#ecf6f5", accent: "#42c2c5" },
  forest: { ink: "#18352b", paper: "#f1f4e8", accent: "#d4df68" },
};
export function posterModel(
  { run, score }: Track,
  show: boolean,
  palette: keyof typeof palettes = "sunset",
  units: Units = "imperial",
) {
  return {
    stats: stats(run, units),
    path: show ? project(run).path : null,
    bars: score.frames.map(
      (b) => 0.16 + b.effort * 0.42 + Math.abs(b.grade) * 3,
    ),
    colors: palettes[palette],
  };
}
function draw(
  canvas: HTMLCanvasElement,
  model: ReturnType<typeof posterModel>,
  layout: "portrait" | "square" | "landscape",
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  const [width, height] =
    layout === "portrait"
      ? [1080, 1920]
      : layout === "landscape"
        ? [1920, 1080]
        : [1080, 1080];
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.fillStyle = model.colors.ink;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = model.colors.accent;
  ctx.font = 'italic 800 76px "Barlow Condensed"';
  ctx.fillText("RACE RADIO", 64, 104);
  ctx.fillStyle = model.colors.paper;
  ctx.font = '600 28px "DM Sans Variable"';
  ctx.fillText("Every run has a soundtrack.", width - 460, 96, 396);
  const centerX = layout === "landscape" ? 520 : 540;
  const centerY =
    layout === "portrait" ? 600 : layout === "landscape" ? 540 : 390;
  const radius = layout === "portrait" ? 318 : 300;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = model.colors.accent;
  ctx.fill();
  ctx.strokeStyle = model.colors.ink;
  for (let r = 84; r < radius - 6; r += 8) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = ctx.strokeStyle = model.colors.paper;
  if (model.path) {
    ctx.save();
    ctx.translate(centerX - 504, centerY - 324);
    ctx.scale(1.8, 1.8);
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(new Path2D(model.path));
    ctx.restore();
  } else
    model.bars.forEach((b, i) => {
      const h = b * 420;
      ctx.fillRect(centerX - 478 + i * 7.5, centerY - h / 2, 4, h);
    });
  const statsTop =
    layout === "portrait" ? 1050 : layout === "landscape" ? 240 : 770;
  const statsLeft = layout === "landscape" ? 1030 : 64;
  const statsWidth = layout === "landscape" ? 820 : 952;
  const rowGap = layout === "portrait" ? 250 : 190;
  ctx.fillRect(statsLeft, statsTop - 54, statsWidth, 2);
  model.stats.forEach(([key, value], i) => {
    const x = statsLeft + (i % 2) * (layout === "landscape" ? 410 : 490),
      y = statsTop + Math.floor(i / 2) * rowGap;
    ctx.font = '500 28px "DM Sans Variable"';
    ctx.fillText(key, x, y);
    ctx.font = 'italic 800 68px "Barlow Condensed"';
    ctx.fillText(value, x, y + 70, layout === "landscape" ? 380 : 450);
  });
}
function with300Ppi(blob: Blob): Promise<Blob> {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    let offset = 8;
    while (offset < bytes.length) {
      const length = view.getUint32(offset);
      const type = String.fromCharCode(
        ...bytes.subarray(offset + 4, offset + 8),
      );
      if (type === "pHYs") return blob;
      if (type === "IDAT" || type === "IEND") break;
      offset += length + 12;
    }
    const chunk = new Uint8Array(21);
    const chunkView = new DataView(chunk.buffer);
    chunkView.setUint32(0, 9);
    chunk.set([112, 72, 89, 115], 4);
    chunkView.setUint32(8, 11811);
    chunkView.setUint32(12, 11811);
    chunk[16] = 1;
    let crc = 0xffffffff;
    for (let i = 4; i < 17; i++) {
      crc ^= chunk[i];
      for (let bit = 0; bit < 8; bit++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    chunkView.setUint32(17, (crc ^ 0xffffffff) >>> 0);
    return new Blob(
      [bytes.subarray(0, offset), chunk, bytes.subarray(offset)],
      { type: "image/png" },
    );
  });
}
export function Poster({ track, units }: { track: Track; units: Units }) {
  const [show, set] = useState(false);
  const [ready, enable] = useState(false);
  const [error, fail] = useState(false);
  const [size, setSize] = useState<"portrait" | "square" | "landscape">(
    "portrait",
  );
  const [palette, setPalette] = useState<keyof typeof palettes>("sunset");
  const dimensions =
    size === "square"
      ? [3600, 3600]
      : size === "landscape"
        ? [4800, 2700]
        : [2700, 4800];
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useMemo(
    () => posterModel(track, show, palette, units),
    [track, show, palette, units],
  );
  const download = useDownload();
  function save() {
    fail(false);
    const id = revision.current;
    enable(false);
    const complete = (blob: Blob | null) => {
      if (id !== revision.current) return;
      enable(true);
      try {
        if (!blob) throw Error();
        void with300Ppi(blob)
          .then((png) => {
            download(png, "png");
            fail(false);
          })
          .catch(() => fail(true));
      } catch {
        fail(true);
      }
    };
    try {
      canvas.current!.toBlob(complete, "image/png");
    } catch {
      complete(null);
    }
  }
  const revision = useRef(0);
  useLayoutEffect(() => {
    const id = ++revision.current;
    enable(false);
    fail(false);
    const el = canvas.current!;
    el.width = dimensions[0];
    el.height = dimensions[1];
    document.fonts.ready
      .then(() => {
        if (id === revision.current) {
          draw(el, model, size);
          enable(true);
        }
      })
      .catch(() => {
        if (id === revision.current) fail(true);
      });
    return () => {
      revision.current++;
    };
  }, [model, size]);
  return (
    <section className="poster">
      <canvas
        ref={canvas}
        width="1080"
        height="1350"
        role="img"
        aria-label={
          (show ? "Route" : "Abstract sound bars") +
          " with " +
          model.stats.flat().join(" ")
        }
      />
      <div>
        <h2>Your race poster</h2>
        <label>
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => set(e.target.checked)}
            aria-describedby="privacy"
          />
          Include my route
        </label>
        <p id="privacy">
          The route is hidden by default. Showing it includes both endpoints and
          can reveal your home or regular destinations.
        </p>
        <div className="poster-choice">
          <span id="poster-size-label">Poster size</span>
          <Select
            value={size}
            onValueChange={(value) => setSize(value as typeof size)}
          >
            <SelectTrigger
              aria-labelledby="poster-size-label"
              className="rr-select"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="portrait">Portrait, 9:16</SelectItem>
              <SelectItem value="square">Square, 1:1</SelectItem>
              <SelectItem value="landscape">Landscape, 16:9</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="poster-choice">
          <span id="poster-colors-label">Poster colors</span>
          <Select
            value={palette}
            onValueChange={(value) =>
              setPalette(value as keyof typeof palettes)
            }
          >
            <SelectTrigger
              aria-labelledby="poster-colors-label"
              className="rr-select"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sunset">Sunset</SelectItem>
              <SelectItem value="ocean">Ocean</SelectItem>
              <SelectItem value="forest">Forest</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {error && (
          <div role="alert">
            {ready
              ? "Couldn’t save the PNG. Try Download PNG again."
              : "Couldn’t draw the poster. Toggle Include my route to retry."}
          </div>
        )}
        <button className="secondary" disabled={!ready} onClick={save}>
          <Download size={18} />
          {ready ? "Download PNG" : "Preparing poster…"}
        </button>
        <small>
          {dimensions[0]} by {dimensions[1]} pixels at 300 PPI
        </small>
      </div>
    </section>
  );
}
