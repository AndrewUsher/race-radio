import { Poster } from "./Poster";
import { Save } from "./Save";
import { useMarkers } from "./useMarkers";
import { Artwork, stats } from "./Artwork";
import { Player } from "./Player";
import { createRoot } from "react-dom/client";
import { useRef, useState, useEffect } from "react";
import { Header, Home, Help } from "./Home";
import { read } from "./activity/parse";
import { analyze, type Activity } from "./activity/run";
import { timeline } from "./activity/timeline";
import { compose, type Energy, type Score } from "./audio/score";
import { render } from "./audio/render";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
export type Track = { run: Activity; score: Score; buffer: AudioBuffer };
type State =
  | { phase: "home"; error?: string }
  | { phase: "preview"; run: Activity }
  | { phase: "Reading" | "Composing" | "Rendering" }
  | { phase: "ready"; track: Track };
function App() {
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js");
  }, []);
  const [state, set] = useState<State>({ phase: "home" });
  const [energy, setEnergy] = useState<Energy>("balanced");
  const [duration, setDuration] = useState(60);
  const generation = useRef(0);
  const pending = useRef(Promise.resolve());
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (generation.current) {
      content.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [state.phase]);
  const profile = useRef<Energy>(energy);
  function load(file: File, selected: Energy) {
    const id = ++generation.current;
    profile.current = selected;
    const current = () => id === generation.current;
    set({ phase: "Reading" });
    pending.current = pending.current.then(async () => {
      if (!current()) return;
      try {
        if (!window.AudioContext || !window.AudioBuffer)
          throw Error("Use a current browser with Web Audio support.");
        const data = await read(file);
        if (!current()) return;
        const run = analyze(data);
        if (current()) set({ phase: "preview", run });
      } catch (e) {
        if (current())
          set({
            phase: "home",
            error:
              e instanceof Error &&
              !(e instanceof DOMException) &&
              !(e instanceof RangeError)
                ? e.message
                : "Unable to create audio. Try a shorter run or restart the browser.",
          });
      }
    });
  }
  async function generate(run: Activity) {
    const id = ++generation.current;
    const current = () => id === generation.current;
    try {
      set({ phase: "Composing" });
      const score = compose(timeline(run), profile.current, duration);
      set({ phase: "Rendering" });
      const buffer = await render(score, current);
      if (current()) set({ phase: "ready", track: { run, score, buffer } });
    } catch (e) {
      if (current()) set({ phase: "home", error: e instanceof Error ? e.message : "Unable to create audio." });
    }
  }
  return (
    <>
      <Header />
      <div ref={content} tabIndex={-1}>
        {state.phase === "home" ? (
          <Home load={load} error={state.error} energy={energy} setEnergy={setEnergy} />
        ) : state.phase === "preview" ? (
          <main className="studio">
            <h1>Review your run</h1>
            <dl>{stats(state.run).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
            <p>{state.run.steps.length} usable points · {state.run.gain === undefined ? "Elevation unavailable" : "Elevation available"}</p>
            <div className="duration-choice">
              <span id="duration-label">Track length</span>
              <Select value={String(duration)} onValueChange={(value) => setDuration(Number(value))}>
                <SelectTrigger aria-labelledby="duration-label" className="rr-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="45">45 seconds</SelectItem>
                  <SelectItem value="60">1 minute</SelectItem>
                  <SelectItem value="75">1 minute 15 seconds</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <button className="primary" onClick={() => void generate(state.run)}>Create soundtrack</button>
            <button className="again" onClick={() => { generation.current++; set({ phase: "home" }); }}>Cancel</button>
          </main>
        ) : (
          <main className="studio">
            {state.phase === "ready" ? (
              <Result {...state.track} />
            ) : (
              <h2 role="status">{state.phase} your run…</h2>
            )}
            <button
              className="again"
              onClick={() => {
                generation.current++;
                set({ phase: "home" });
              }}
            >
              {state.phase === "ready" ? "Try another run" : "Cancel"}
            </button>
          </main>
        )}
      </div>
      <Help />
    </>
  );
}
function Result(track: Track) {
  const { run, buffer } = track;
  const { marker, height, cue, update } = useMarkers(track);
  return (
    <>
      <div className="results">
        <Artwork marker={marker} height={height} run={run} />
        <div>
          <h1>Your soundtrack</h1>
          <dl aria-label="Text summary of your run">
            {stats(run).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {!!(run.breaks || run.skipped) && (
            <small>
              {run.breaks} recording gaps · {run.skipped} skipped points
            </small>
          )}

          <Player buffer={buffer} onTime={update} />
          <strong ref={cue} />
          <small>
            Faster stretches add beats. Climbs lift the melody, descents soften
            it and pauses leave space.
          </small>
          <Save buffer={buffer} run={run} />
        </div>
      </div>
      <Poster track={track} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
