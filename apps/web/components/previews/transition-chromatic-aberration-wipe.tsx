"use client";

import { transitionChromaticAberrationWipe } from "../../registry/bases/default/primitives/chromatic-aberration-wipe";
import {
  TransitionSeriesPreview,
} from "./transition-previews";

export const TransitionChromaticAberrationWipePreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionChromaticAberrationWipe({
      durationInFrames,
    })}
    label={{
      name: "Chromatic aberration wipe",
      beforeDetail: "Colour channels split apart as the wipe passes",
      afterDetail: "Channels re-converge on the new scene",
    }}
  />
);
