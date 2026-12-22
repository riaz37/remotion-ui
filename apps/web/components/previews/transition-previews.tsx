"use client";

import type { ComponentProps } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { TransitionLightLeak } from "../../registry/bases/default/primitives/transition-light-leak";
import { transitionClockWipe } from "../../registry/bases/default/primitives/transition-clock-wipe";
import { transitionFade } from "../../registry/bases/default/primitives/transition-fade";
import { transitionSlide } from "../../registry/bases/default/primitives/transition-slide";
import { transitionWipe } from "../../registry/bases/default/primitives/transition-wipe";
import { ProductCard, PreviewFrame } from "./preview-frame";
import { DARK_STAGE, LIGHT_STAGE, PreviewStageProvider } from "./preview-stage";
import { PREVIEW_DEFAULTS, previewFrames } from "@/lib/preview-config";

/** Every frame count in this file is authored at 30 fps; `previewFrames` scales it. */
const TRANSITION_FRAMES = 18;
/**
 * Two scenes overlapping by TRANSITION_FRAMES must fill the whole 120-frame
 * preview composition: 69 + 69 - 18 = 120. At 54 the series ran out at frame 90
 * and every transition tile spent its last quarter on an empty stage.
 */
const SCENE_DURATION = (PREVIEW_DEFAULTS.durationInFrames + TRANSITION_FRAMES) / 2;

/**
 * The two scenes are deliberately opposite in luminance. Two dark cards read as
 * one continuous frame, which hides which way a wipe travelled, whether a push
 * moved both scenes, and whether the background ever showed through the cut.
 */

/**
 * Per-transition labeling: each of the 18 transition previews names the
 * transition it demonstrates and describes what its own before/after beat
 * actually looks like, instead of every tile sharing the same
 * "Editorial opener" / "Feature spotlight" placeholder pair.
 */
export type TransitionLabel = {
  name: string;
  beforeDetail: string;
  afterDetail: string;
};

const DEFAULT_LABEL: TransitionLabel = {
  name: "Scene cut",
  beforeDetail: "Holds the setup",
  afterDetail: "Carries the payoff",
};

const BeforeScene: React.FC<{ label?: TransitionLabel }> = ({
  label = DEFAULT_LABEL,
}) => (
  <PreviewStageProvider tokens={LIGHT_STAGE}>
    <PreviewFrame lane="cuts">
      <ProductCard kicker="Before" title={label.name} detail={label.beforeDetail} />
    </PreviewFrame>
  </PreviewStageProvider>
);

const AfterScene: React.FC<{ label?: TransitionLabel }> = ({
  label = DEFAULT_LABEL,
}) => (
  <PreviewStageProvider tokens={DARK_STAGE}>
    <PreviewFrame lane="cuts">
      <ProductCard kicker="After" title={label.name} detail={label.afterDetail} />
    </PreviewFrame>
  </PreviewStageProvider>
);

type TransitionConfig = {
  presentation: unknown;
  timing: unknown;
};

/** Builds the transition for a length already in the composition's frames. */
type TransitionFactory = (durationInFrames: number) => TransitionConfig;

/**
 * `firstScene` / `secondScene` exist for presentations whose *midpoint* is the
 * one frame with nothing to show: a card flip is edge-on exactly halfway
 * through, so centring the cut on frame 60 parks the audit's 50% sample on a
 * bare backdrop. Moving the cut earlier keeps the pair filling the window
 * (`first + second - TRANSITION_FRAMES` must equal the composition length)
 * while putting a turned, shaded face under the sample.
 */
function TransitionSeriesPreview({
  transition,
  firstScene = SCENE_DURATION,
  secondScene = SCENE_DURATION,
  label,
}: {
  transition: TransitionFactory;
  /** In 30 fps frames, like every default here. */
  firstScene?: number;
  secondScene?: number;
  label?: TransitionLabel;
}) {
  const { fps } = useVideoConfig();
  // Scale the overlap and both scenes alike, so first + second - overlap
  // still equals the (scaled) composition length.
  const overlap = previewFrames(TRANSITION_FRAMES, fps);
  const first = previewFrames(firstScene, fps);
  const second = previewFrames(secondScene, fps);
  return (
    <AbsoluteFill>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={first}>
          <BeforeScene label={label} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          {...(transition(overlap) as ComponentProps<typeof TransitionSeries.Transition>)}
        />
        <TransitionSeries.Sequence durationInFrames={second}>
          <AfterScene label={label} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
}

/**
 * An overlay does *not* shorten the series the way a transition does, so the
 * light-leak preview cannot reuse `SCENE_DURATION`: 69 + 69 = 138 against a
 * 120-frame composition truncated Scene two and moved the cut to frame 69,
 * where the audit's 18 / 60 / 108 samples straddle it, and the flare (the whole
 * component) appeared in none of them.
 *
 * Two scenes, no overlap: 60 + 60 = 120, so the cut is exactly frame 60. The
 * overlay is centred on the cut by `TransitionSeries` itself
 * (`overlayFrom = cutPoint - durationInFrames / 2`), so 24 frames spans 48-72
 * and the 50% sample lands on the flare peak.
 */
const OVERLAY_SCENE_DURATION = PREVIEW_DEFAULTS.durationInFrames / 2;
const OVERLAY_FRAMES = 24;

const LIGHT_LEAK_LABEL: TransitionLabel = {
  name: "Light leak",
  beforeDetail: "Sits under an incoming warm flare",
  afterDetail: "Clears once the flare burns off",
};

function OverlaySeriesPreview() {
  const { fps } = useVideoConfig();
  const scene = previewFrames(OVERLAY_SCENE_DURATION, fps);
  const overlay = previewFrames(OVERLAY_FRAMES, fps);
  return (
    <AbsoluteFill>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={scene}>
          <BeforeScene label={LIGHT_LEAK_LABEL} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Overlay durationInFrames={overlay}>
          {/* Just under full intensity, so the peak frame still shows the cut
              it is covering rather than a blown-out plate. */}
          <TransitionLightLeak seed={2} hueShift={28} intensity={0.86} />
        </TransitionSeries.Overlay>
        <TransitionSeries.Sequence durationInFrames={scene}>
          <AfterScene label={LIGHT_LEAK_LABEL} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
}

// `transitionClockWipe` reads the composition size itself, so the preview no
// longer needs a `useVideoConfig()` wrapper just to hand it width and height.
export const TransitionClockWipePreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionClockWipe({ durationInFrames })}
    label={{
      name: "Clock wipe",
      beforeDetail: "Masked behind a sweeping clock hand",
      afterDetail: "Revealed once the sweep completes a full turn",
    }}
  />
);

export const TransitionFadePreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionFade({ durationInFrames })}
    label={{
      name: "Fade",
      beforeDetail: "Cross-dissolves toward the next take",
      afterDetail: "Fades up out of the dissolve",
    }}
  />
);

export const TransitionSlidePreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionSlide({
      direction: "from-left",
      durationInFrames,
    })}
    label={{
      name: "Slide",
      beforeDetail: "Slides off toward the right edge",
      afterDetail: "Slides in from the left to take its place",
    }}
  />
);

export const TransitionWipePreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionWipe({
      direction: "from-left",
      durationInFrames,
    })}
    label={{
      name: "Wipe",
      beforeDetail: "Covered by a hard edge sweeping left to right",
      afterDetail: "Uncovered as the edge clears the frame",
    }}
  />
);

export const TransitionLightLeakPreview: React.FC = () => (
  <OverlaySeriesPreview />
);

export { TransitionSeriesPreview, BeforeScene, AfterScene, SCENE_DURATION, TRANSITION_FRAMES };
