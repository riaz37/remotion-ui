import type { ReactNode } from "react";
import { AbsoluteFill, Freeze, useCurrentFrame } from "remotion";

/** `[from, to]` in local frames, both ends included. */
export type MotionBlurWindow = readonly [number, number];

export type MotionBlurProps = {
  /**
   * Must read `useCurrentFrame()` itself. Styles computed outside this
   * component are the same in every sample, so nothing would blur.
   */
  children: ReactNode;
  /**
   * Frames to blur. Outside them the shot is drawn once, so a hold costs
   * nothing extra. Leave it out to blur every frame.
   */
  windows?: readonly MotionBlurWindow[];
  /** Solid colour behind each sample. The samples have to be opaque to average. */
  background?: string;
  /** Share of a frame the shutter stays open, 0-1. */
  shutter?: number;
  /** Moments averaged per frame. A power of two. */
  samples?: number;
};

export function isMoving(
  frame: number,
  windows: readonly MotionBlurWindow[] | undefined,
): boolean {
  return windows === undefined || windows.some(([from, to]) => frame >= from && frame <= to);
}

/** The moments one frame is averaged from, oldest first, ending on `frame`. */
export function sampleFrames(frame: number, samples: number, shutter: number): number[] {
  if (!Number.isInteger(samples) || samples < 1 || !Number.isInteger(Math.log2(samples))) {
    throw new Error(`MotionBlur: samples must be a power of two, got ${samples}`);
  }
  return Array.from({ length: samples }, (_, index) =>
    Math.max(0, frame - (shutter * (samples - 1 - index)) / samples),
  );
}

/**
 * Averages the samples in pairs: the second half at 50% over the first half,
 * recursively. Stacking them all at 1/n instead rounds every pixel once per
 * sample, which visibly tints light backgrounds while the blur is on.
 */
const Average: React.FC<{
  frames: number[];
  background: string;
  children: ReactNode;
}> = ({ frames, background, children }) => {
  if (frames.length === 1) {
    return (
      <AbsoluteFill style={{ background, overflow: "hidden" }}>
        <Freeze frame={frames[0]}>{children}</Freeze>
      </AbsoluteFill>
    );
  }
  const half = frames.length / 2;
  return (
    <>
      <Average frames={frames.slice(0, half)} background={background}>
        {children}
      </Average>
      <AbsoluteFill style={{ opacity: 0.5 }}>
        <Average frames={frames.slice(half)} background={background}>
          {children}
        </Average>
      </AbsoluteFill>
    </>
  );
};

/**
 * Real motion blur for a full-frame shot: each frame is the average of several
 * moments inside the shutter, so anything that moves smears along its own path
 * and anything still stays sharp.
 *
 * Wrap a scene, or a whole `TransitionSeries`, and pass the fast frames as
 * `windows`. Keep audio and video outside: every sample mounts the children.
 */
export const MotionBlur: React.FC<MotionBlurProps> = ({
  children,
  windows,
  background = "#000000",
  shutter = 0.8,
  samples = 16,
}) => {
  const frame = useCurrentFrame();
  const frames = isMoving(frame, windows) ? sampleFrames(frame, samples, shutter) : [frame];
  return (
    <Average frames={frames} background={background}>
      {children}
    </Average>
  );
};
