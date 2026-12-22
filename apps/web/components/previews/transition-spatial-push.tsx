"use client";

import { transitionSpatialPush } from "../../registry/bases/default/primitives/spatial-push";
import {
  TransitionSeriesPreview,
} from "./transition-previews";

export const TransitionSpatialPushPreview: React.FC = () => (
  <TransitionSeriesPreview
    transition={(durationInFrames) => transitionSpatialPush({
      durationInFrames,
      direction: "from-left",
    })}
    label={{
      name: "Spatial push",
      beforeDetail: "Pushed off-frame to the right",
      afterDetail: "Pushes in from the left to take its place",
    }}
  />
);
