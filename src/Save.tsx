import { useState, useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { wavCancellable } from "./audio/wav";
import type { Activity } from "./activity/run";
import type { Units } from "./Artwork";
export function useDownload() {
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  return (blob: Blob, extension: string, baseName = "race-radio") => {
    const a = document.createElement("a"),
      url = URL.createObjectURL(blob);
    urls.current.add(url);
    a.href = url;
    a.download = baseName + "." + extension;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      urls.current.delete(url);
    }, 30000);
  };
}
export function Save({
  buffer,
  run,
  units,
}: {
  buffer: AudioBuffer;
  run: Activity;
  units: Units;
}) {
  const download = useDownload();
  const [busy, set] = useState(false),
    [error, fail] = useState(false),
    [progress, setProgress] = useState(0),
    [status, setStatus] = useState("");
  const cancel = useRef<AbortController | null>(null);
  return (
    <div>
      <button
        className="secondary"
        disabled={busy}
        onClick={async () => {
          set(true);
          fail(false);
          setStatus("Preparing the WAV file.");
          setProgress(0);
          cancel.current = new AbortController();
          try {
            const blob = await wavCancellable(
              buffer,
              cancel.current.signal,
              setProgress,
            );
            download(blob, "wav");
            setStatus("WAV download started.");
          } catch {
            if (!cancel.current.signal.aborted) {
              fail(true);
              setStatus(
                "The browser could not prepare this WAV. Close other tabs and try again.",
              );
            } else setStatus("WAV export cancelled.");
          } finally {
            cancel.current = null;
            set(false);
          }
        }}
      >
        <Download size={18} />
        {busy ? `Preparing WAV ${Math.round(progress * 100)}%` : "Download WAV"}
      </button>
      {busy && (
        <button
          className="export-cancel"
          onClick={() => cancel.current?.abort()}
        >
          Cancel WAV export
        </button>
      )}
      {status && (
        <div
          className="export-status"
          role={error ? "alert" : "status"}
          aria-live="polite"
        >
          {status}
        </div>
      )}
      <small>
        If the WAV opens in a new view, use Share, then Save to Files.
      </small>
      <button
        className="secondary"
        onClick={() =>
          download(
            new Blob(
              [
                JSON.stringify(
                  {
                    generatedSeconds: Math.round(buffer.duration),
                    distance: Number(
                      (units === "metric"
                        ? run.d / 1000
                        : run.d / 1609.344
                      ).toFixed(2),
                    ),
                    distanceUnit: units === "metric" ? "km" : "mi",
                    elapsedSeconds: Math.round(run.elapsed),
                    movingPaceSeconds: Math.round(
                      units === "metric" ? run.pace : run.pace * 1.609344,
                    ),
                    movingPaceUnit: units === "metric" ? "per km" : "per mi",
                    ascent:
                      run.gain === undefined
                        ? null
                        : Math.round(
                            units === "metric" ? run.gain : run.gain * 3.28084,
                          ),
                    descent:
                      run.loss === undefined
                        ? null
                        : Math.round(
                            units === "metric" ? run.loss : run.loss * 3.28084,
                          ),
                    elevationUnit: units === "metric" ? "m" : "ft",
                  },
                  null,
                  2,
                ),
              ],
              { type: "application/json" },
            ),
            "json",
            "race-radio-run-summary",
          )
        }
      >
        Download run summary
      </button>
    </div>
  );
}
