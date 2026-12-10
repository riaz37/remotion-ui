import { Audio } from "@remotion/media";

export type SfxCue = {
  /** Audio URL: `staticFile("sfx/whoosh.wav")` or a CORS-enabled remote URL. */
  src: string;
  /** Frame the sound starts on. Use `grid.at(bar, beat)` from `beat-grid` to cue on the music. */
  at: number;
  /** 0–1 volume for this cue, multiplied by the track volume. Default 1. */
  volume?: number;
  /** Source frames to play. Omit to play the whole file. */
  durationInFrames?: number;
  /** Playback speed. Values above 1 also raise the pitch. Default 1. */
  playbackRate?: number;
  /** Label shown on the timeline in Remotion Studio. */
  name?: string;
};

export type SfxCuesProps = {
  cues: readonly SfxCue[];
  /** Track volume applied to every cue, so sound effects sit under the music. Default 1. */
  volume?: number;
  muted?: boolean;
  /** Frames each cue mounts early so it has buffered by its first frame. Default 15. */
  premountFor?: number;
};

export type ResolvedSfxCue = Required<Pick<SfxCue, "src" | "at" | "volume" | "playbackRate">> &
  Pick<SfxCue, "durationInFrames" | "name"> & { key: string };

function fail(index: number, message: string): never {
  throw new Error(`sfx-cues: cue ${index} ${message}`);
}

/** Validates and orders cues. Pure, so it can be tested and reused for previews. */
export function resolveSfxCues(cues: readonly SfxCue[], volume: number): ResolvedSfxCue[] {
  if (!Number.isFinite(volume) || volume < 0) {
    throw new Error(`sfx-cues: volume must be ≥ 0 (got ${volume}).`);
  }
  return cues
    .map((cue, index): ResolvedSfxCue => {
      if (typeof cue.src !== "string" || cue.src.length === 0) fail(index, "needs a src.");
      if (!Number.isFinite(cue.at) || cue.at < 0) fail(index, `has at=${cue.at}; it must be a frame ≥ 0.`);
      const cueVolume = cue.volume ?? 1;
      if (!Number.isFinite(cueVolume) || cueVolume < 0) fail(index, `has volume=${cueVolume}; it must be ≥ 0.`);
      const rate = cue.playbackRate ?? 1;
      if (!Number.isFinite(rate) || rate <= 0) fail(index, `has playbackRate=${rate}; it must be > 0.`);
      if (cue.durationInFrames !== undefined && !(cue.durationInFrames > 0)) {
        fail(index, `has durationInFrames=${cue.durationInFrames}; it must be > 0.`);
      }
      return {
        src: cue.src,
        at: Math.round(cue.at),
        volume: cueVolume * volume,
        playbackRate: rate,
        durationInFrames: cue.durationInFrames,
        name: cue.name,
        key: `${index}:${cue.src}`,
      };
    })
    .sort((a, b) => a.at - b.at);
}

/**
 * Schedules sound effects on frames. Each cue is one `@remotion/media` `<Audio>`
 * placed with `from`, so it renders in sync and shows up as its own clip in Studio.
 * Renders nothing visible.
 */
export function SfxCues({ cues, volume = 1, muted = false, premountFor = 15 }: SfxCuesProps) {
  const resolved = resolveSfxCues(cues, volume);
  return (
    <>
      {resolved.map((cue) => (
        <Audio
          key={cue.key}
          src={cue.src}
          from={cue.at}
          durationInFrames={cue.durationInFrames}
          volume={cue.volume}
          playbackRate={cue.playbackRate}
          muted={muted}
          premountFor={premountFor}
          name={cue.name ?? cue.src.split("/").pop()}
        />
      ))}
    </>
  );
}
