import {
  resolveTransitionTiming,
  type TransitionVariant,
} from "@/remotion/lib/transition-timing";
import { spatialPush } from "@/remotion/primitives/spatial-push";

export type SlideDirection =
  | "from-left"
  | "from-right"
  | "from-top"
  | "from-bottom";

export type TransitionSlideConfig = {
  durationInFrames?: number;
  direction?: SlideDirection;
  variant?: TransitionVariant;
};

/** Slide transition config for use with TransitionSeries.Transition */
export function transitionSlide({
  durationInFrames,
  direction = "from-left",
  variant = "editorial",
}: TransitionSlideConfig = {}) {
  return {
    // The built-in `slide()` leaves a flickering hairline between the scenes.
    presentation: spatialPush({ direction }),
    timing: resolveTransitionTiming({
      durationInFrames,
      defaultFrames: 22,
      variant,
    }),
  };
}

/** Total overlap frames consumed by a slide transition */
export function getTransitionSlideDuration(
  config: TransitionSlideConfig = {},
  fps: number,
): number {
  return transitionSlide(config).timing.getDurationInFrames({ fps });
}
