import type { TransitionPresentation } from "@remotion/transitions";
import { AbsoluteFill, useVideoConfig } from "remotion";
import {
  resolveTransitionTiming,
  type TransitionVariant,
} from "@/remotion/lib/transition-timing";

export type ZoomThroughDirection = "in" | "out";

export type ZoomThroughProps = {
  /** Scale the camera reaches at the cut. 2.4 pushes well past the frame edge. */
  maxScale?: number;
  /** Blur in px at the cut, the fastest point of the move. 0 at both ends. */
  blurPeak?: number;
  /** `in` pushes the camera through the frame; `out` pulls back from it. */
  direction?: ZoomThroughDirection;
};

/** Share of the window after which the incoming scene replaces the outgoing one. */
const CUT_AT = 0.5;
/** Bends each half towards the cut, so the move is fastest where the scenes swap. */
const PUNCH = 1.6;

/**
 * How far a scene is from rest (0-1), and whether it is the one on screen.
 *
 * The scenes are never on screen together. One leaves at full speed, the other
 * arrives at that same speed and settles, so the swap hides inside the move
 * instead of showing two overlapping headlines. Exactly 0 at rest.
 */
export function zoomThroughPhase(
  progress: number,
  isEntering: boolean,
): { displace: number; visible: boolean } {
  const linear = isEntering ? (1 - progress) / (1 - CUT_AT) : progress / CUT_AT;
  return {
    displace: Math.pow(Math.min(1, Math.max(0, linear)), PUNCH),
    visible: isEntering ? progress >= CUT_AT : progress < CUT_AT,
  };
}

const ZoomThroughPresentation: React.FC<
  React.ComponentProps<
    NonNullable<TransitionPresentation<ZoomThroughProps>["component"]>
  >
> = ({
  children,
  presentationProgress,
  presentationDirection,
  passedProps: { maxScale = 2.4, blurPeak = 8, direction = "in" },
}) => {
  const { width, height } = useVideoConfig();
  const isEntering = presentationDirection === "entering";
  const { displace, visible } = zoomThroughPhase(presentationProgress, isEntering);

  const blur = Math.max(0, blurPeak) * displace;
  /* A blurred layer goes part-transparent at its edges. Grow it past the frame
   * by about 3 sigma, measured against the short side. */
  const overscan = 1 + (6 * blur) / Math.min(width, height);
  /* Exponential, so the zoom reads as a constant camera speed. Pulling back
   * shrinks the outgoing scene, so its own colours fill the frame behind it. */
  const shrinks = direction === "out" && !isEntering;
  const scale = Math.pow(maxScale, shrinks ? -displace : displace) * overscan;

  return (
    <AbsoluteFill style={{ opacity: visible ? 1 : 0, overflow: "hidden" }}>
      {shrinks && visible && displace > 0 ? (
        <AbsoluteFill style={{ scale: 3, filter: `blur(${0.12 * Math.min(width, height)}px)` }}>
          {children}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{
          scale: scale.toFixed(5),
          filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export function zoomThrough(
  props: ZoomThroughProps = {},
): TransitionPresentation<ZoomThroughProps> {
  return { component: ZoomThroughPresentation, props };
}

export type TransitionZoomThroughConfig = {
  durationInFrames?: number;
  maxScale?: number;
  blurPeak?: number;
  direction?: ZoomThroughDirection;
  variant?: TransitionVariant;
};

export function transitionZoomThrough({
  durationInFrames,
  maxScale = 2.4,
  blurPeak = 8,
  direction = "in",
  // `editorial` like every other transition in the set. `springTiming` is at 90%
  // of its travel by the midpoint of its own window, so the camera move landed
  // in the first quarter of the cut and the remaining three quarters held a
  // settled card — the exact failure `transition-timing.ts` documents.
  variant = "editorial",
}: TransitionZoomThroughConfig = {}) {
  return {
    presentation: zoomThrough({ maxScale, blurPeak, direction }),
    timing: resolveTransitionTiming({
      durationInFrames,
      defaultFrames: 20,
      variant,
    }),
  };
}

export function getTransitionZoomThroughDuration(
  config: TransitionZoomThroughConfig = {},
  fps: number,
): number {
  return transitionZoomThrough(config).timing.getDurationInFrames({ fps });
}
