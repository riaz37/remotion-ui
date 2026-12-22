"use client";

import { ComparisonTable } from "../../registry/bases/default/scenes/comparison-table";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const ComparisonTablePreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <ComparisonTable holdSeconds={3.35} />
  </ScenePreviewPlate>
);
