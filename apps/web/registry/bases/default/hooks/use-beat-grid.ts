import { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  createBeatGrid,
  type BeatGrid,
  type BeatGridConfig,
  type BeatPosition,
  type PulseOptions,
} from "@/remotion/lib/beat-grid";

export type UseBeatGridOptions = Omit<BeatGridConfig, "fps"> &
  PulseOptions & {
    /**
     * Frame to read. Defaults to `useCurrentFrame()`, which is relative to the
     * nearest `<Sequence>`; pass the composition frame to stay on the song's grid.
     */
    frame?: number;
  };

export type UseBeatGridResult = BeatPosition & {
  grid: BeatGrid;
  frame: number;
  /** 1 on each beat onset, easing to 0. */
  pulse: number;
};

/** The beat grid at the composition's fps, plus where the current frame sits on it. */
export function useBeatGrid({
  bpm,
  beatsPerBar,
  offsetFrames,
  decayBeats,
  frame: frameOverride,
}: UseBeatGridOptions): UseBeatGridResult {
  const { fps } = useVideoConfig();
  const currentFrame = useCurrentFrame();
  const frame = frameOverride ?? currentFrame;
  const grid = useMemo(
    () => createBeatGrid({ bpm, fps, beatsPerBar, offsetFrames }),
    [bpm, fps, beatsPerBar, offsetFrames],
  );
  return {
    grid,
    frame,
    ...grid.position(frame),
    pulse: grid.pulse(frame, { decayBeats }),
  };
}
