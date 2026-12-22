"use client";

import { FaqAccordion } from "../../registry/bases/default/scenes/faq-accordion";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const FaqAccordionPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <FaqAccordion holdSeconds={6.3} />
  </ScenePreviewPlate>
);
