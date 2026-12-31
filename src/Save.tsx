import { useState, useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { wav } from "./audio/wav";
export function useDownload() {
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  return (blob: Blob, extension: string) => {
    const a = document.createElement("a"),
      url = URL.createObjectURL(blob);
    urls.current.add(url);
    a.href = url;
    a.download = "race-radio." + extension;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      urls.current.delete(url);
    }, 30000);
  };
}
export function Save({ buffer }: { buffer: AudioBuffer }) {
  const download = useDownload();
  const [busy, set] = useState(false),
    [error, fail] = useState(false);
  return (
    <div>
      <button
        className="secondary"
        disabled={busy}
        onClick={() => {
          set(true);
          fail(false);
          try {
            download(wav(buffer), "wav");
          } catch {
            fail(true);
          } finally {
            setTimeout(() => set(false), 800);
          }
        }}
      >
        <Download size={18} />
        Download WAV
      </button>
      {error && <div role="alert">Free some memory and try again.</div>}
      <small>If the file opens, use Share and then Save to Files.</small>
    </div>
  );
}
