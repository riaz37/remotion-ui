"use client";

import { CalloutSpotlight } from "../../registry/bases/default/scenes/callout-spotlight";
import { DEMO_MEDIA_PLAIN_SRC } from "@/lib/demo-assets";

/** The tag unfolds from 0.75s; `holdSeconds={3.27}` folds it across frame 108 of 120. */
export const CalloutSpotlightPreview: React.FC = () => (
  <CalloutSpotlight
    kicker="Tutorial"
    title="Point viewers to the action"
    subtitle="Lift a region out of the capture"
    backgroundSrc={DEMO_MEDIA_PLAIN_SRC}
    sourceWidth={1280}
    sourceHeight={720}
    target={{ x: 154, y: 306, width: 500, height: 112 }}
    holdSeconds={3.27}
  />
);
