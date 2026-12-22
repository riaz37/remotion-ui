"use client";

import { SplitScreen } from "../../registry/bases/default/scenes/split-screen";
import { DEMO_MEDIA_PLAIN_SRC, DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/**
 * The wipe runs 1.6s to 2.55s, so frame 60 is mid-travel, and
 * `holdSeconds={3.27}` closes the panel across frame 108 of 120.
 */
export const SplitScreenPreview: React.FC = () => (
  <SplitScreen
    title="Before / after"
    left={{ src: DEMO_MEDIA_PLAIN_SRC, label: "Prototype" }}
    right={{ src: DEMO_PHOTO_SRC, label: "Final clip" }}
    wipeAtSeconds={1.6}
    holdSeconds={3.27}
  />
);
