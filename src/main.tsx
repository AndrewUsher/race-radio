import { Poster } from "./Poster";
import { Save } from "./Save";
import { useMarkers } from "./useMarkers";
import { Artwork, stats, type Units } from "./Artwork";
import { Player } from "./Player";
import { createRoot } from "react-dom/client";
import { useRef, useState, useEffect } from "react";
import { Header, Home, Help } from "./Home";
import { read } from "./activity/parse";
import { analyze, type Activity } from "./activity/run";
import { timeline } from "./activity/timeline";
import { compose, type Energy, type Score } from "./audio/score";
import { render } from "./audio/render";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
export type Track = { run: Activity; score: Score; buffer: AudioBuffer };
type State =
  | { phase: "home"; error?: string }
  | { phase: "preview"; run: Activity; error?: string }
  | {
      phase: "Reading" | "Composing" | "Rendering";
      run?: Activity;
      progress?: number;
      filename?: string;
    }
  | { phase: "ready"; track: Track };
function preference<T extends string>(
  key: string,
  fallback: T,
  allowed: readonly T[],
): T {
  try {
    const value = localStorage.getItem(key) as T | null;
    return value && allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function App() {
  useEffect(() => {
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker.register("/sw.js");
  }, []);
  const [state, set] = useState<State>({ phase: "home" });
  const [energy, setEnergyState] = useState<Energy>(() =>
    preference("race-radio-energy", "balanced", [
      "balanced",
      "gentle",
      "driving",
    ]),
  );
  const [duration, setDurationState] = useState(() =>
    Number(preference("race-radio-duration", "60", ["45", "60", "75"])),
  );
  const [units, setUnitsState] = useState<Units>(() =>
    preference("race-radio-units", "imperial", ["metric", "imperial"]),
  );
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
  function changeEnergy(value: Energy) {
    setEnergyState(value);
    profile.current = value;
    try {
      localStorage.setItem("race-radio-energy", value);
    } catch {
      /* Storage can be disabled. */
    }
  }
  function changeDuration(value: number) {
    setDurationState(value);
    try {
      localStorage.setItem("race-radio-duration", String(value));
    } catch {
      /* Storage can be disabled. */
    }
  }
  function changeUnits(value: Units) {
    setUnitsState(value);
    try {
      localStorage.setItem("race-radio-units", value);
    } catch {
      /* Storage can be disabled. */
    }
  }
  function load(file: File, selected: Energy) {
    const id = ++generation.current;
    profile.current = selected;
    const current = () => id === generation.current;
    set({ phase: "Reading", filename: file.name });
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
      set({ phase: "Composing", run });
      const score = compose(timeline(run), profile.current, duration);
      set({ phase: "Rendering", run, progress: 0 });
      const buffer = await render(score, current, (progress) => {
        if (current()) set({ phase: "Rendering", run, progress });
      });
      if (current()) set({ phase: "ready", track: { run, score, buffer } });
    } catch (e) {
      if (current())
        set({
          phase: "preview",
          run,
          error: e instanceof Error ? e.message : "Unable to create audio.",
        });
    }
  }
  return (
    <>
      <Header />
      <div ref={content} tabIndex={-1}>
        {state.phase === "home" ? (
          <Home
            load={load}
            error={state.error}
            energy={energy}
            setEnergy={changeEnergy}
          />
        ) : state.phase === "preview" ? (
          <main className="studio">
            <h1>Review your run</h1>
            <dl>
              {stats(state.run, units).map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p>
              {state.run.steps.length} usable{" "}
              {state.run.steps.length === 1 ? "point" : "points"}.{" "}
              {state.run.gain === undefined
                ? "Elevation data is unavailable, so climb figures are omitted."
                : "Elevation data is included."}
            </p>
            <div className="duration-choice">
              <span id="units-label">Distance units</span>
              <Select
                value={units}
                onValueChange={(value) => changeUnits(value as Units)}
              >
                <SelectTrigger
                  aria-labelledby="units-label"
                  className="rr-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imperial">Miles and feet</SelectItem>
                  <SelectItem value="metric">Kilometers and meters</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="duration-choice">
              <span id="duration-label">Soundtrack length</span>
              <Select
                value={String(duration)}
                onValueChange={(value) => changeDuration(Number(value))}
              >
                <SelectTrigger
                  aria-labelledby="duration-label"
                  className="rr-select"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="45">45 seconds</SelectItem>
                  <SelectItem value="60">1 minute</SelectItem>
                  <SelectItem value="75">1 minute 15 seconds</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {state.error && (
              <p className="inline-error" role="alert">
                {state.error} Your run is still ready to use.
              </p>
            )}
            <button
              className="primary"
              onClick={() => void generate(state.run)}
            >
              Create soundtrack
            </button>
            <button
              className="again"
              onClick={() => {
                generation.current++;
                set({ phase: "home" });
              }}
            >
              Choose another run
            </button>
          </main>
        ) : (
          <main className="studio">
            {state.phase === "ready" ? (
              <Result
                {...state.track}
                units={units}
                onUnitsChange={changeUnits}
              />
            ) : (
              <section
                className="generation"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                <h2>
                  {state.phase === "Reading"
                    ? "Reading your GPX"
                    : state.phase === "Composing"
                      ? "Building your soundtrack"
                      : "Rendering your audio"}
                </h2>
                {state.phase === "Reading" && state.filename && (
                  <p>{state.filename}</p>
                )}
                {state.phase === "Composing" && (
                  <p>Mapping pace, elevation, and pauses into musical cues.</p>
                )}
                {state.phase === "Rendering" && (
                  <p>Your audio is being created in this browser.</p>
                )}
                {state.phase === "Rendering" && (
                  <>
                    <progress
                      aria-label="Audio rendering progress"
                      max="1"
                      value={state.progress ?? 0}
                    />
                    <span>{Math.round((state.progress ?? 0) * 100)}%</span>
                  </>
                )}
              </section>
            )}
            <button
              className="again"
              onClick={() => {
                generation.current++;
                if (state.phase !== "ready" && state.run)
                  set({ phase: "preview", run: state.run });
                else set({ phase: "home" });
              }}
            >
              {state.phase === "ready"
                ? "Try another run"
                : state.run
                  ? "Back to run review"
                  : "Cancel"}
            </button>
          </main>
        )}
      </div>
      <Help />
    </>
  );
}
function Result(
  track: Track & { units: Units; onUnitsChange: (units: Units) => void },
) {
  const { run, buffer } = track;
  const { marker, height, cue, update } = useMarkers(track);
  return (
    <>
      <div className="results">
        <Artwork marker={marker} height={height} run={run} />
        <div>
          <h1>Your soundtrack</h1>
          <dl aria-label="Text summary of your run">
            {stats(run, track.units).map(([key, value]) => (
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

          <div className="result-unit-choice">
            <label htmlFor="result-units">Distance units</label>
            <Select
              value={track.units}
              onValueChange={(value) => track.onUnitsChange(value as Units)}
            >
              <SelectTrigger id="result-units" className="rr-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="imperial">Miles and feet</SelectItem>
                <SelectItem value="metric">Kilometers and meters</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Player buffer={buffer} onTime={update} />
          <strong ref={cue} />
          <small>
            Faster stretches add beats. Climbs lift the melody, descents soften
            it and pauses leave space.
          </small>
          <Save buffer={buffer} run={run} units={track.units} />
        </div>
      </div>
      <Poster track={track} units={track.units} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
