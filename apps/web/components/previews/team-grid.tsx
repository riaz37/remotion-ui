"use client";

import { TeamGrid } from "../../registry/bases/default/scenes/team-grid";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const TeamGridPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <TeamGrid holdSeconds={3.35} />
  </ScenePreviewPlate>
);
