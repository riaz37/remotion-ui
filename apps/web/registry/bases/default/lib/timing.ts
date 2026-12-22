import { Easing, interpolate, useVideoConfig } from "remotion";

export const DEFAULT_FPS = 30;

/** Crisp UI entrance curve from Remotion timing best practices */
export const EASING_ENTER = Easing.bezier(0.16, 1, 0.3, 1);

/** Exit curve — accelerates away (Easing.in) */
export const EASING_EXIT = Easing.in(Easing.cubic);

/**
 * Cut curves, measured frame by frame from launch films that feel continuous.
 * None of them overshoot. Use them in pairs: a shot leaves on
 * `EASING_CUT_OUT`, and the next one arrives on `EASING_CUT_IN` moving the
 * same way, so the speed carries across the cut instead of stopping at it.
 */
/** Into a cut: slow to start, still fast when the cut lands. 230-470 ms. */
export const EASING_CUT_OUT = Easing.bezier(0.9, 0.1, 0.8, 0.8);
/** Out of a cut: starts at peak speed, then decelerates. 180-380 ms. */
export const EASING_CUT_IN = Easing.bezier(0.15, 0.6, 0.3, 0.9);
/** Long landing that never bounces. 500-1200 ms; follow it with `drift()`. */
export const EASING_SETTLE = Easing.bezier(0.15, 0.9, 0.25, 1);

/**
 * Converts a frame count authored at 30 fps to the composition's frame rate,
 * so a default takes the same time in a 60 fps video. Identity at 30 fps.
 *
 * Only for a component's own defaults: a frame count the caller passed in is
 * already in their frames.
 */
export function framesAtFps(framesAt30: number, fps: number): number {
  return (framesAt30 * fps) / DEFAULT_FPS;
}

/**
 * A timing prop's value, or its default authored at 30 fps. Whole-frame
 * defaults stay whole, because they end up in `<Sequence>` and loop lengths.
 */
export function useDefaultFrames(
  value: number | undefined,
  framesAt30: number,
): number {
  const { fps } = useVideoConfig();
  if (value !== undefined) return value;
  const frames = framesAtFps(framesAt30, fps);
  return Number.isInteger(framesAt30) ? Math.max(1, Math.round(frames)) : frames;
}

/**
 * A converter from frames authored at 30 fps to whole frames at the
 * composition's rate, for a component's own fixed timings (scene lengths,
 * transition overlaps) so they last the same time at 60 fps. Whole-frame
 * inputs stay whole, because they end up in `<Sequence>` lengths; fractional
 * ones (a 3.4-frame stagger) stay exact.
 */
export function useFramesAt30(): (framesAt30: number) => number {
  const { fps } = useVideoConfig();
  return (framesAt30) => {
    const frames = framesAtFps(framesAt30, fps);
    return Number.isInteger(framesAt30) ? Math.round(frames) : frames;
  };
}

/**
 * One 0-1 move that passes through a cut without slowing down. The split is
 * chosen so the speed leaving the cut matches the speed going into it: the
 * exit curve ends at slope 1 and the enter curve starts at slope 4.
 */
export function throughCut(
  frame: number,
  { from, cut, to }: { from: number; cut: number; to: number },
): number {
  if (!(from < cut && cut < to)) {
    throw new Error(`throughCut: expected from < cut < to, got ${from}, ${cut}, ${to}`);
  }
  const lead = cut - from;
  const split = (4 * lead) / (to - cut + 4 * lead);
  return frame <= cut
    ? split * enterProgress(frame, from, lead, EASING_CUT_OUT)
    : split + (1 - split) * enterProgress(frame, cut, to - cut, EASING_CUT_IN);
}

/**
 * Scale for a hold: a slow, constant push, so a settled shot never freezes.
 * `perSecond` is the growth per second; 0.012-0.036 reads as alive, not zooming.
 */
export function drift(frame: number, fps: number, perSecond = 0.018): number {
  return 1 + (Math.max(0, frame) / fps) * perSecond;
}

export function secondsToFrames(seconds: number, fps = DEFAULT_FPS): number {
  return Math.round(seconds * fps);
}

export function framesToSeconds(frames: number, fps = DEFAULT_FPS): number {
  return frames / fps;
}

export function staggerDelay(
  index: number,
  staggerInFrames: number,
  baseDelayInFrames = 0,
): number {
  return baseDelayInFrames + index * staggerInFrames;
}

/** Normalized 0→1 enter progress with default ease-out curve */
export function enterProgress(
  frame: number,
  delayInFrames: number,
  durationInFrames: number,
  easing = EASING_ENTER,
): number {
  return interpolate(
    frame,
    [delayInFrames, delayInFrames + durationInFrames],
    [0, 1],
    {
      easing,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
}

/** Normalized 0→1 exit progress with default ease-in curve */
export function exitProgress(
  frame: number,
  delayInFrames: number,
  durationInFrames: number,
  easing = EASING_EXIT,
): number {
  return interpolate(
    frame,
    [delayInFrames, delayInFrames + durationInFrames],
    [0, 1],
    {
      easing,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
}
