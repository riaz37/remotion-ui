"use client";

import { BRollStack } from "../../registry/bases/default/scenes/b-roll-stack";
import { DEMO_MEDIA_ALT_PLAIN_SRC, DEMO_MEDIA_PLAIN_SRC, DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/** A print lands every 1.1s, and `holdSeconds={4.95}` sweeps the pile across frame 148 of 165. */
export const BRollStackPreview: React.FC = () => (
  <BRollStack
    kicker="Supporting visuals"
    title="Proof shots behind narration"
    caption="Screen captures, process clips, customer moments"
    holdSeconds={4.95}
    items={[
      { src: DEMO_PHOTO_SRC, title: "On location", caption: "Golden hour" },
      { src: DEMO_MEDIA_PLAIN_SRC, title: "Product screen", caption: "Feature walkthrough" },
      { src: DEMO_MEDIA_ALT_PLAIN_SRC, title: "Customer result", caption: "Proof point" },
    ]}
  />
);
