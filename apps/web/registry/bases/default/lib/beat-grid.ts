/**
 * Musical time for Remotion: state an edit in bars and beats, get frames back.
 *
 * Every boundary in a music-led video ("cut on bar 4", "hit on beat 3 of bar 7")
 * becomes a pure function of the tempo, so changing `bpm` re-times the whole
 * edit. Positions are rounded from the absolute beat count, never by summing
 * rounded pieces, so tempos that do not divide the frame rate (119.85 BPM at
 * 30 fps) never drift.
 *
 * Bars are 1-indexed like a DAW (bar 1 starts the music); beats inside a bar are
 * 0-indexed and may be fractional (`0.25` is the first 16th note after the beat).
 */

export type BeatGridConfig = {
  /** Tempo in beats per minute. */
  bpm: number;
  /** Composition frame rate. */
  fps: number;
  /** Beats in one bar. Default 4. */
  beatsPerBar?: number;
  /** Frame at which bar 1 begins. Default 0. */
  offsetFrames?: number;
};

export type BeatPosition = {
  /** 1-indexed bar. Frames before bar 1 report bar 0 (and below). */
  bar: number;
  /** 0-indexed whole beat inside the bar. */
  beat: number;
  /** 0–1 progress through the current beat. */
  beatProgress: number;
  /** 0–1 progress through the current bar. */
  barProgress: number;
  /** Whole beats elapsed since bar 1 (negative before it). */
  totalBeats: number;
};

export type PulseOptions = {
  /** How many beats the pulse takes to fall from 1 to 0. Default 1. */
  decayBeats?: number;
};

/** A cue as `[bar]` or `[bar, beat]`. */
export type BeatCue = readonly [bar: number, beat?: number];

export type BeatGrid = {
  readonly bpm: number;
  readonly fps: number;
  readonly beatsPerBar: number;
  readonly offsetFrames: number;
  /** Exact (unrounded) frames per beat. */
  readonly framesPerBeat: number;
  /** Duration of `n` beats in whole frames. */
  beats: (n: number) => number;
  /** Duration of `n` bars in whole frames. */
  bars: (n: number) => number;
  /** Frame where `bar` (1-indexed) plus `beat` (0-indexed) lands. */
  at: (bar: number, beat?: number) => number;
  /** Frames for a list of cues, in order. */
  frames: (cues: readonly BeatCue[]) => number[];
  /** Musical position of a frame. */
  position: (frame: number) => BeatPosition;
  /** 1 on every beat onset, easing to 0 over `decayBeats`. 0 before bar 1. */
  pulse: (frame: number, options?: PulseOptions) => number;
};

function assertFinitePositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`beat-grid: ${name} must be a positive number (got ${value}).`);
  }
}

const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

export function createBeatGrid(config: BeatGridConfig): BeatGrid {
  const { bpm, fps, beatsPerBar = 4, offsetFrames = 0 } = config;
  assertFinitePositive(bpm, "bpm");
  assertFinitePositive(fps, "fps");
  if (!Number.isInteger(beatsPerBar) || beatsPerBar < 1) {
    throw new Error(`beat-grid: beatsPerBar must be a whole number ≥ 1 (got ${beatsPerBar}).`);
  }
  if (!Number.isFinite(offsetFrames)) {
    throw new Error(`beat-grid: offsetFrames must be finite (got ${offsetFrames}).`);
  }

  const framesPerBeat = (60 * fps) / bpm;
  const beats = (n: number) => Math.round(n * framesPerBeat);
  const bars = (n: number) => beats(n * beatsPerBar);

  const at = (bar: number, beat = 0) => {
    if (!Number.isFinite(bar) || bar < 1) {
      throw new Error(`beat-grid: bar is 1-indexed and must be ≥ 1 (got ${bar}).`);
    }
    if (!Number.isFinite(beat)) {
      throw new Error(`beat-grid: beat must be finite (got ${beat}).`);
    }
    return Math.round(offsetFrames + ((bar - 1) * beatsPerBar + beat) * framesPerBeat);
  };

  const position = (frame: number): BeatPosition => {
    const exact = (frame - offsetFrames) / framesPerBeat;
    const totalBeats = Math.floor(exact);
    return {
      bar: Math.floor(totalBeats / beatsPerBar) + 1,
      beat: mod(totalBeats, beatsPerBar),
      beatProgress: exact - totalBeats,
      barProgress: mod(exact, beatsPerBar) / beatsPerBar,
      totalBeats,
    };
  };

  const pulse = (frame: number, options: PulseOptions = {}) => {
    const { decayBeats = 1 } = options;
    assertFinitePositive(decayBeats, "decayBeats");
    const { totalBeats, beatProgress } = position(frame);
    if (totalBeats < 0) return 0;
    const t = Math.min(beatProgress / decayBeats, 1);
    return (1 - t) * (1 - t);
  };

  return {
    bpm,
    fps,
    beatsPerBar,
    offsetFrames,
    framesPerBeat,
    beats,
    bars,
    at,
    frames: (cues) => cues.map(([bar, beat]) => at(bar, beat)),
    position,
    pulse,
  };
}

export type TrackOffsetOptions = {
  /** Where the track's downbeat or drop sits, in seconds into the file. */
  dropSeconds: number;
  /** Bar the drop should land on. */
  bar: number;
  /** Beat inside that bar. Default 0. */
  beat?: number;
};

/**
 * Seconds to trim from the start of a music file so the moment at `dropSeconds`
 * lands exactly on `bar`. Pass `Math.round(result * fps)` as `<Audio trimBefore>`.
 */
export function trackOffsetFor(grid: BeatGrid, options: TrackOffsetOptions): number {
  const { dropSeconds, bar, beat = 0 } = options;
  const offset = dropSeconds - grid.at(bar, beat) / grid.fps;
  if (offset < 0) {
    throw new Error(
      `beat-grid: the drop at ${dropSeconds}s comes before bar ${bar} (${grid.at(bar, beat) / grid.fps}s into the video); move it to an earlier bar.`,
    );
  }
  return offset;
}
