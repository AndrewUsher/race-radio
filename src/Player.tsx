import { useEffect, useState, useMemo } from "react";
import { Play, Pause, RotateCcw, Volume2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
export function clock(seconds: number) {
  const s = Math.floor(seconds);
  return (
    (s >= 3600 ? Math.floor(s / 3600) + ":" : "") +
    String(Math.floor(s / 60) % 60).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
}
class Transport {
  context?: AudioContext;
  gain?: GainNode;
  source?: AudioBufferSourceNode;
  offset = 0;
  anchor = 0;
  volume = 0.8;
  rate = 1;
  version = 0;
  buffer: AudioBuffer;
  constructor(buffer: AudioBuffer) {
    this.buffer = buffer;
  }
  get position() {
    return Math.min(
      this.buffer.duration,
      this.offset +
        (this.source
          ? (this.context!.currentTime - this.anchor) * this.rate
          : 0),
    );
  }
  pause() {
    this.version++;
    this.offset = this.position;
    this.source?.stop();
    this.source?.disconnect();
    this.source = undefined;
  }
  seek(seconds: number) {
    const resume = !!this.source;
    this.pause();
    this.offset = Math.max(0, Math.min(this.buffer.duration, seconds));
    if (resume && this.offset < this.buffer.duration) this.start();
  }
  start() {
    const ctx = this.context!;
    const source = ctx.createBufferSource();
    source.buffer = this.buffer;
    source.playbackRate.value = this.rate;
    source.connect(this.gain!);
    this.anchor = ctx.currentTime;
    source.start(0, this.offset);
    this.source = source;
    source.onended = () => {
      if (source === this.source) {
        this.offset = this.buffer.duration;
        this.source = undefined;
      }
    };
  }
  async play(restart = false) {
    this.pause();
    const id = this.version;
    if (restart || this.offset >= this.buffer.duration) this.offset = 0;
    if (!this.context) {
      const ctx = (this.context = new AudioContext());
      this.gain = ctx.createGain();
      this.gain.gain.value = this.volume;
      this.gain.connect(ctx.destination);
    }
    await this.context.resume();
    if (id === this.version) this.start();
  }
}
export function Player({
  buffer,
  onTime,
}: {
  buffer: AudioBuffer;
  onTime?: (time: number) => void;
}) {
  const player = useMemo(() => new Transport(buffer), [buffer]);
  const [time, set] = useState(0),
    [playing, toggle] = useState(false),
    [error, fail] = useState(""),
    [rate, setRate] = useState(1),
    [announcement, announce] = useState("");
  function sync() {
    set(player.position);
    onTime?.(player.position);
    toggle(!!player.source);
  }
  async function play(restart = false) {
    try {
      fail("");
      await player.play(restart);
      player.context!.onstatechange = () => {
        if (player.context?.state !== "running") {
          player.pause();
          fail(
            "Playback paused by the browser. Press Play to resume from this position.",
          );
          sync();
        }
      };
      sync();
      announce(restart ? "Track restarted." : "Playback started.");
    } catch {
      fail("Playback unavailable. Check audio settings and try again.");
    }
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        player.pause();
        sync();
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      player.pause();
      if (player.context) {
        player.context.onstatechange = null;
        void player.context.close();
      }
    };
  }, [player]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    function frame() {
      sync();
      if (player.source) id = requestAnimationFrame(frame);
    }
    frame();
    return () => cancelAnimationFrame(id);
  }, [playing, player, onTime]);
  return (
    <section
      aria-label="Playback"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === " ") {
          e.preventDefault();
          if (playing) {
            player.pause();
            announce("Playback paused.");
            sync();
          } else void play();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          player.seek(player.position + (e.key === "ArrowRight" ? 5 : -5));
          sync();
        }
      }}
    >
      <small>
        Focus playback, then use Space to play or pause and arrow keys to seek 5
        seconds.
      </small>
      <div className="transport">
        <span>{clock(time)}</span>
        <Input
          type="range"
          aria-label="Seek"
          min="0"
          max={buffer.duration}
          step="any"
          value={time}
          aria-valuetext={`${clock(time)} of ${clock(buffer.duration)}`}
          onChange={(e) => {
            player.seek(+e.target.value);
            sync();
          }}
        />
        <span>{clock(buffer.duration)}</span>
      </div>
      <div className="transport">
        <button
          className="primary"
          onClick={() => {
            if (playing) {
              player.pause();
              announce("Playback paused.");
              sync();
            } else void play();
          }}
        >
          {playing ? (
            <>
              <Pause />
              Pause
            </>
          ) : (
            <>
              <Play />
              Play
            </>
          )}
        </button>
        <button
          aria-label={time >= buffer.duration ? "Replay" : "Restart"}
          onClick={() => void play(true)}
        >
          <RotateCcw />
        </button>
        <label className="volume-control" htmlFor="playback-volume">
          <Volume2 aria-hidden="true" /> Volume
        </label>
        <label className="speed-control">
          Speed{" "}
          <Select
            value={String(rate)}
            onValueChange={(value) => {
              const next = Number(value);
              if (player.source) {
                player.offset = player.position;
                player.anchor = player.context!.currentTime;
                player.source.playbackRate.value = next;
              }
              player.rate = next;
              setRate(next);
              sync();
            }}
          >
            <SelectTrigger aria-label="Playback speed" className="rr-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.75">0.75×</SelectItem>
              <SelectItem value="1">1×</SelectItem>
              <SelectItem value="1.25">1.25×</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <Input
          id="playback-volume"
          type="range"
          aria-label="Volume"
          min="0"
          max="1"
          step=".01"
          defaultValue=".8"
          onChange={(e) => {
            player.volume = +e.target.value;
            player.gain?.gain.setTargetAtTime(
              player.volume,
              player.context!.currentTime,
              0.02,
            );
          }}
        />
      </div>
      <div role="status" aria-live="polite">
        {error || announcement}
      </div>
    </section>
  );
}
