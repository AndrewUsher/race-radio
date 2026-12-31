import { Download } from "lucide-react";
import { useDownload } from "./Save";
import { useRef, useState, useLayoutEffect, useMemo } from "react";
import type { Track } from "./main";
import { project, stats } from "./Artwork";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
const palettes = {
  sunset: { ink: "#191915", paper: "#f6f4eb", accent: "#ff6138" },
  ocean: { ink: "#102b3a", paper: "#ecf6f5", accent: "#42c2c5" },
  forest: { ink: "#18352b", paper: "#f1f4e8", accent: "#d4df68" },
};
export function posterModel({ run, score }: Track, show: boolean, palette: keyof typeof palettes = "sunset") {
  return {
    stats: stats(run),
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
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  ctx.scale(canvas.width / 1080, canvas.height / 1350);
  ctx.fillStyle = model.colors.ink;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = model.colors.accent;
  ctx.font = 'italic 800 88px "Barlow Condensed"';
  ctx.fillText("RACE RADIO", 64, 114);
  ctx.fillStyle = "#f6f4eb";
  ctx.font = '600 30px "DM Sans Variable"';
  ctx.fillText("Every run has a soundtrack.", 620, 106, 400);
  ctx.beginPath();
  ctx.arc(540, 540, 352, 0, Math.PI * 2);
  ctx.fillStyle = model.colors.accent;
  ctx.fill();
  ctx.strokeStyle = model.colors.ink;
  for (let r = 96; r < 346; r += 8) {
    ctx.beginPath();
    ctx.arc(540, 540, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = ctx.strokeStyle = model.colors.paper;
  if (model.path) {
    ctx.save();
    ctx.translate(36, 216);
    ctx.scale(1.8, 1.8);
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(new Path2D(model.path));
    ctx.restore();
  } else
    model.bars.forEach((b, i) => {
      const h = b * 470;
      ctx.fillRect(62 + i * 7.5, 540 - h / 2, 4, h);
    });
  ctx.fillRect(64, 958, 952, 2);
  model.stats.forEach(([key, value], i) => {
    const x = 64 + (i % 2) * 490,
      y = 1024 + Math.floor(i / 2) * 155;
    ctx.font = '500 32px "DM Sans Variable"';
    ctx.fillText(key, x, y);
    ctx.font = 'italic 800 80px "Barlow Condensed"';
    ctx.fillText(value, x, y + 82, 450);
  });
}
export function Poster({ track }: { track: Track }) {
  const [show, set] = useState(false);
  const [ready, enable] = useState(false);
  const [error, fail] = useState(false);
  const [size, setSize] = useState("portrait");
  const [palette, setPalette] = useState<keyof typeof palettes>("sunset");
  const dimensions = size === "square" ? [1080, 1080] : size === "landscape" ? [1350, 1080] : [1080, 1350];
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useMemo(() => posterModel(track, show, palette), [track, show, palette]);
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
        download(blob, "png");
        fail(false);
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
          draw(el, model);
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
          Showing the full route exposes both endpoints and may reveal your
          home.
        </p>
        <div className="poster-choice">
          <span id="poster-size-label">Poster size</span>
          <Select value={size} onValueChange={setSize}>
            <SelectTrigger aria-labelledby="poster-size-label" className="rr-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="portrait">Portrait · 1080 × 1350</SelectItem>
              <SelectItem value="square">Square · 1080 × 1080</SelectItem>
              <SelectItem value="landscape">Landscape · 1350 × 1080</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="poster-choice">
          <span id="poster-colors-label">Poster colors</span>
          <Select value={palette} onValueChange={(value) => setPalette(value as keyof typeof palettes)}>
            <SelectTrigger aria-labelledby="poster-colors-label" className="rr-select"><SelectValue /></SelectTrigger>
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
          Download PNG
        </button>
        <small>{dimensions[0]} × {dimensions[1]} px</small>
      </div>
    </section>
  );
}
