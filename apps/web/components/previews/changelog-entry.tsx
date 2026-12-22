"use client";

import { ChangelogEntry } from "../../registry/bases/default/scenes/changelog-entry";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The last of five changes finishes at 3.84s, so the preview runs 5s and
 * `holdSeconds` puts the 90% sample (frame 135 of 150) mid-exit.
 */
export const ChangelogEntryPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <ChangelogEntry holdSeconds={4.2} />
  </ScenePreviewPlate>
);
