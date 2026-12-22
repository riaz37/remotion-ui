import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  sampleTrack,
  type Animatable,
  type KeyframeTrack,
  type KeyValue,
  type TrackOptions,
} from "../../registry/bases/default/lib/ae-motion";

/**
 * Preview timings are written in frames at 30 fps. These keep a demo on that
 * clock whatever rate the docs player runs at, so a 60 fps preview plays the
 * same moves at the same speed, only smoother.
 */

/** The current frame counted in 30ths of a second. Never feed it to `spring()` with the real fps. */
export function useFrame30(): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame * 30) / fps;
}

/** A keyframe track written at 30 fps, played at the same speed at any frame rate. */
export function track30<V extends KeyValue>(
  track: KeyframeTrack<V>,
  options?: Omit<TrackOptions, "fps">,
): Animatable<V> {
  return ({ time }) => sampleTrack(track, time * 30, options);
}
