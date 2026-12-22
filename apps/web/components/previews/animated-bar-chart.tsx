"use client";

import { AnimatedBarChart } from "../../registry/bases/default/scenes/animated-bar-chart";
import { DEMO_BAR_DATA } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The leader breaks the scale at 1.3s. `holdSeconds` puts the 90% sample
 * (frame 108 of 120) in the middle of the bars dropping out.
 */
export const AnimatedBarChartPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <AnimatedBarChart
      title="Views by format"
      subtitle="Last quarter, all channels"
      data={DEMO_BAR_DATA}
      highlightLabel="Shorts"
      holdSeconds={3.27}
    />
  </ScenePreviewPlate>
);
