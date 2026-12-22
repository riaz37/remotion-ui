import type { TransitionPresentation } from "@remotion/transitions";
import { AbsoluteFill } from "remotion";
import {
  resolveTransitionTiming,
  type TransitionVariant,
} from "@/remotion/lib/transition-timing";

export type WipeDirection =
  | "from-left"
  | "from-right"
  | "from-top"
  | "from-bottom";

export type TransitionWipeConfig = {
  durationInFrames?: number;
  direction?: WipeDirection;
  variant?: TransitionVariant;
};

type WipeProps = { direction: WipeDirection };

/** `inset()` for the incoming scene, with `hidden` percent still to uncover. */
const WIPE_INSET: Record<WipeDirection, (hidden: number) => string> = {
  "from-left": (hidden) => `inset(0 ${hidden}% 0 0)`,
  "from-right": (hidden) => `inset(0 0 0 ${hidden}%)`,
  "from-top": (hidden) => `inset(0 0 ${hidden}% 0)`,
  "from-bottom": (hidden) => `inset(${hidden}% 0 0 0)`,
};

/**
 * Only the incoming scene is clipped. Clipping both to complementary halves,
 * as the built-in `wipe()` does, antialiases both edges at the seam and the
 * background shows between them as a hairline.
 */
const WipePresentation: React.FC<
  React.ComponentProps<NonNullable<TransitionPresentation<WipeProps>["component"]>>
> = ({ children, presentationProgress, presentationDirection, passedProps: { direction } }) => {
  const clipped = presentationDirection === "entering" && presentationProgress < 1;
  return (
    <AbsoluteFill
      style={{
        clipPath: clipped
          ? WIPE_INSET[direction]((1 - presentationProgress) * 100)
          : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

function wipe(props: WipeProps): TransitionPresentation<WipeProps> {
  return { component: WipePresentation, props };
}

/** Wipe transition config for use with TransitionSeries.Transition */
export function transitionWipe({
  durationInFrames,
  direction = "from-left",
  variant = "editorial",
}: TransitionWipeConfig = {}) {
  return {
    presentation: wipe({ direction }),
    timing: resolveTransitionTiming({
      durationInFrames,
      defaultFrames: 22,
      variant,
    }),
  };
}

export function getTransitionWipeDuration(
  config: TransitionWipeConfig = {},
  fps: number,
): number {
  return transitionWipe(config).timing.getDurationInFrames({ fps });
}
