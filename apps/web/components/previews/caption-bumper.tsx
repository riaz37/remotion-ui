"use client";

import { CaptionBumper } from "../../registry/bases/default/scenes/caption-bumper";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const CaptionBumperPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <CaptionBumper
      text="This is the moment viewers remember."
      holdSeconds={4.05}
    />
  </ScenePreviewPlate>
);
