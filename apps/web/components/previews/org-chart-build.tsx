"use client";

import { OrgChartBuild } from "../../registry/bases/default/scenes/org-chart-build";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * Levels drop 0.62s apart, so frame 18 catches the root, frame 60 (2.0s) the
 * third level falling out from under the second, and `holdSeconds={3.27}`
 * puts frame 108 mid-exit, deepest level first.
 */
export const OrgChartBuildPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <OrgChartBuild holdSeconds={3.27} />
  </ScenePreviewPlate>
);
