"use client";

import { LogoWall } from "../../registry/bases/default/scenes/logo-wall";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const LogoWallPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <LogoWall holdSeconds={3.27} />
  </ScenePreviewPlate>
);
