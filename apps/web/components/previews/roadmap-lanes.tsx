"use client";

import { RoadmapLanes } from "../../registry/bases/default/scenes/roadmap-lanes";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const RoadmapLanesPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <RoadmapLanes holdSeconds={3.35} />
  </ScenePreviewPlate>
);
