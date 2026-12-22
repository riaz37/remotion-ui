"use client";

import { LowerThird } from "../../registry/bases/default/scenes/lower-third";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";
import { AbsoluteFill, Img } from "remotion";

/** Leaves across the 90% sample (frame 86 of 96 = 2.88s). */
export const LowerThirdPreview: React.FC = () => (
  <AbsoluteFill>
    <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <LowerThird
      title="Mina Patel"
      subtitle="Founder, Northstar Studio"
      badge="Live"
      holdSeconds={2.66}
    />
  </AbsoluteFill>
);
