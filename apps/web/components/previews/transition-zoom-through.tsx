"use client";

import { transitionZoomThrough } from "../../registry/bases/default/primitives/zoom-through";
import {
  TransitionSeriesPreview,
} from "./transition-previews";

export const TransitionZoomThroughPreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionZoomThrough({ durationInFrames })}
    label={{
      name: "Zoom through",
      beforeDetail: "Zooms forward through the frame",
      afterDetail: "Emerges out the other side of the zoom",
    }}
  />
);
