"use client";

import { PricingCard } from "../../registry/bases/default/scenes/pricing-card";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * Frame 18 lands in the price roll (0.3s to 1.2s), frame 60 on the receipt
 * tearing off, and `holdSeconds={3.27}` puts frame 108 mid-exit. See
 * docs-internal/preview-audit-rubric.md.
 */
export const PricingCardPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <PricingCard holdSeconds={3.27} />
  </ScenePreviewPlate>
);
