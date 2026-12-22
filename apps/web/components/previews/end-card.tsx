"use client";

import { EndCard } from "../../registry/bases/default/scenes/end-card";
import { DEMO_COPY } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The button grows back from 4.17s, so the 90% sample (4.5s) is mid-exit and the
 * loop closes on the colour it opens with.
 */
export const EndCardPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <EndCard
      holdSeconds={4.17}
      title="Ready to ship?"
      cta={DEMO_COPY.endCard.ctaLabel}
      url={DEMO_COPY.endCard.ctaUrl}
      subtitle="Copy the scenes into your repo and render today."
      handles={["@remotionui", "github.com/remotion-ui"]}
    />
  </ScenePreviewPlate>
);
