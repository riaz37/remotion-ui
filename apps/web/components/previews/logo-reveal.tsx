"use client";

import { LogoReveal } from "../../registry/bases/default/scenes/logo-reveal";
import { DEMO_LOGO_PATH } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The tagline lands at 2s. The mark takes the name back from 3.27s, so the 90%
 * sample (3.6s) catches it on the way out.
 */
export const LogoRevealPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <LogoReveal
      pathD={DEMO_LOGO_PATH}
      wordmark="Remotion UI"
      tagline="Copy-paste motion components"
      holdSeconds={3.27}
    />
  </ScenePreviewPlate>
);
