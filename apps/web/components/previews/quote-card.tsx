"use client";

import { QuoteCard } from "../../registry/bases/default/scenes/quote-card";
import { DEMO_COPY } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The marks close from 3.07s, so the 90% sample (3.39s) catches them moving.
 */
export const QuoteCardPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <QuoteCard
      quote={DEMO_COPY.quote.text}
      emphasis="read and change"
      author={DEMO_COPY.quote.attribution}
      role="Head of Video, Northwind"
      holdSeconds={3.07}
    />
  </ScenePreviewPlate>
);
