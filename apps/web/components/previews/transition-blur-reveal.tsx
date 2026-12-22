"use client";

import { transitionBlurReveal } from "../../registry/bases/default/primitives/blur-reveal";
import {
  TransitionSeriesPreview,
} from "./transition-previews";

export const TransitionBlurRevealPreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionBlurReveal({ durationInFrames })}
    label={{
      name: "Blur reveal",
      beforeDetail: "Softens into a heavy blur",
      afterDetail: "Sharpens back into focus",
    }}
  />
);
