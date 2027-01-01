import { useRef, useState } from "react";
import { Upload, LockKeyhole, ChevronRight, AudioLines } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import "./style.css";
export function example(hill: boolean) {
  const points = Array.from({ length: 501 }, (_, i) => {
    const a = (i * Math.PI) / 250,
      r = hill ? 0.013 : 0.007;
    const x =
      r * (Math.cos(a) + 0.24 * Math.sin(3 * a) + 0.07 * Math.cos(8 * a));
    const y =
      r * (Math.sin(a) + 0.16 * Math.cos(4 * a) + 0.06 * Math.sin(11 * a));
    return `<trkpt lat="${y}" lon="${x}"><ele>${hill ? 120 - 65 * Math.cos(a * 2) : 10}</ele><time>${new Date(1700000000000 + (hill ? 6000 : 3200) * i).toISOString()}</time></trkpt>`;
  });
  return new File(
    ["<gpx><trk><trkseg>", ...points, "</trkseg></trk></gpx>"],
    hill ? "ridge.gpx" : "park.gpx",
  );
}
export function RecordArt() {
  return (
    <svg className="record" viewBox="0 0 500 500" aria-hidden="true">
      <defs>
        <clipPath id="disc">
          <circle cx="250" cy="250" r="246" />
        </clipPath>
        <linearGradient id="shine" x2=".8" y2="1">
          <stop stopColor="#080909" />
          <stop offset=".46" stopColor="#41413b" />
          <stop offset=".6" stopColor="#161615" />
          <stop offset="1" stopColor="#080908" />
        </linearGradient>
      </defs>
      <g clipPath="url(#disc)">
        <circle cx="250" cy="250" r="246" fill="url(#shine)" />
        {Array.from({ length: 55 }, (_, i) => (
          <circle
            key={i}
            cx="250"
            cy="250"
            r={83 + i * 2.92}
            stroke="#bcbcb4"
            strokeOpacity={i % 13 === 0 ? 0.42 : 0.17}
            fill="none"
          />
        ))}
        <circle cx="250" cy="250" r="87" fill="#ff592e" />
        <circle cx="250" cy="250" r="8" fill="#f7f5ea" />
        {Array.from({ length: 49 }, (_, i) => {
          const path = Array.from({ length: 201 }, (_, j) => {
            const x = j * 2.5;
            const peak = (c: number, w: number) =>
              Math.exp(-(((x - c) / w) ** 2));
            const z =
              peak(130 + i * 2, 44) * 75 +
              peak(340 - i * 0.8, 33 + i * 0.35) * 116 +
              peak(405, 25) * 45 +
              peak(62, 40) * 30;
            const y =
              349 +
              i * 3.6 -
              z *
                (1 - i / 65) *
                (1 +
                  0.08 * Math.sin(j * 0.49 + i * 0.08) +
                  0.03 * Math.sin(j * 1.61)) +
              13 * Math.sin(j * 0.04 + i * 0.13);
            return x + "," + y.toFixed(1);
          });
          return (
            <polygon
              key={i}
              points={"0,600 " + path.join(" ") + " 500,600"}
              fill="#151513"
              stroke={i === 13 ? "#ff592e" : "#f5efda"}
              strokeWidth={i === 13 ? 3 : 1.25}
            />
          );
        })}
      </g>
    </svg>
  );
}
export function Header() {
  return (
    <header>
      <a className="brand" href="./">
        <AudioLines size={36} strokeWidth={3} /> Race Radio
      </a>
      <a
        href="#help"
        onClick={() => {
          const el = document.querySelector("details");
          if (el) el.open = true;
        }}
      >
        How it works
      </a>
    </header>
  );
}
export function Help() {
  return (
    <footer>
      <details id="help">
        <summary>How do I get a GPX file?</summary>
        <p>
          Open a completed run on your activity provider’s website. Look in the
          activity menu for Export GPX, unzip the download if needed, then
          choose the .gpx file here. Use a recorded track with timestamps, not a
          planned course.
        </p>
        <p>
          Race Radio uses pace for rhythm and terrain for melody. Your browser
          makes the music locally. Nothing from your run is uploaded. Use a
          recorded GPX under 5 MiB with timestamps and a time zone.
        </p>
      </details>
    </footer>
  );
}
export function Home({
  load,
  error,
  energy,
  setEnergy,
}: {
  load: (f: File, energy: "balanced" | "gentle" | "driving") => void;
  error?: string;
  energy: "balanced" | "gentle" | "driving";
  setEnergy: (energy: "balanced" | "gentle" | "driving") => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [warning, warn] = useState("");
  const [drag, setDrag] = useState(false);
  function pick(files: FileList | null) {
    if (!files?.length) return;
    if (files.length !== 1) return warn("Choose one .gpx file at a time.");
    if (!files[0].name.toLowerCase().endsWith(".gpx"))
      return warn("This file type isn’t supported. Choose a .gpx file.");
    if (files[0].size > 5 * 1024 ** 2)
      return warn("This GPX is larger than 5 MiB. Choose a smaller file.");
    warn("");
    load(files[0], energy);
  }
  return (
    <main
      className={drag ? "drag" : ""}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        pick(e.dataTransfer.files);
      }}
    >
      <section className="hero">
        <div>
          <h1>
            Every run has
            <br />a soundtrack.
          </h1>
          <p>
            Turn your route, pace and elevation into a 45-, 60-, or 75-second
            track you can play, download, and share.
          </p>
          <input
            hidden
            ref={input}
            type="file"
            accept=".gpx"
            onChange={(e) => {
              pick(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="actions">
            <button
              className="primary"
              aria-describedby="warning"
              onClick={() => input.current?.click()}
            >
              <Upload size={20} />
              Choose GPX
            </button>
            <span>or drop a file here</span>
          </div>
          <div className="energy-choice">
            <span id="energy-label">Musical energy</span>
            <Select
              value={energy}
              onValueChange={(value) => setEnergy(value as typeof energy)}
            >
              <SelectTrigger
                aria-labelledby="energy-label"
                className="rr-select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balanced">Balanced</SelectItem>
                <SelectItem value="gentle">Gentle</SelectItem>
                <SelectItem value="driving">Driving</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div id="warning" role="alert" aria-live="polite">
            {warning || error}
          </div>
          <small>
            <LockKeyhole size={15} /> Your GPX is processed in this browser and
            isn’t uploaded.
          </small>
        </div>
        <RecordArt />
      </section>
      <section className="examples">
        <h2>Try a sample run</h2>
        {["Park loop", "Ridge run"].map((name, i) => (
          <button key={name} onClick={() => load(example(!!i), energy)}>
            <span>
              {name}
              <small>{i ? "Hilly" : "Flat"}</small>
            </span>
            <time
              aria-label={`Sample elapsed time ${i ? "50 minutes" : "26 minutes 40 seconds"}`}
              dateTime={i ? "PT50M" : "PT26M40S"}
            >
              {i ? "50:00" : "26:40"}
            </time>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ))}
      </section>
    </main>
  );
}
