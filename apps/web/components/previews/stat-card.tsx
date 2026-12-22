"use client";

import { StatCard } from "../../registry/bases/default/scenes/stat-card";
import { ScenePreviewPlate } from "./scene-preview-plate";

// A four-figure value against a `max`, so the roll has enough states to be
// caught mid-count by a sampled still and the frame stops short of full. The
// change is drawn to scale: 12% of last week's level.
export const StatCardPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <StatCard
      value={1284}
      max={1500}
      suffix=""
      label="Renders this week"
      caption="Target 1,500 · resets Monday"
      delta={12}
      holdSeconds={3.37}
    />
  </ScenePreviewPlate>
);
