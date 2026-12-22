"use client";

import { Sequence } from "remotion";
import { HookCard } from "../../registry/bases/default/scenes/hook-card";
import { DEMO_COPY } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The promise takes the frame at 1.75s. `holdSeconds` puts the 90% sample
 * (frame 108 of 120) in the middle of the lines shutting again.
 */
export const HookCardPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <Sequence from={0}>
      <HookCard
        holdSeconds={3.27}
        kicker={DEMO_COPY.creatorHook.eyebrow}
        headline={DEMO_COPY.creatorHook.headline}
        emphasis="first second"
        subtitle={DEMO_COPY.creatorHook.subtitle}
      />
    </Sequence>
  </ScenePreviewPlate>
);
