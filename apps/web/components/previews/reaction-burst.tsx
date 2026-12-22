"use client";

import { AbsoluteFill, Img } from "remotion";
import { ReactionBurst } from "../../registry/bases/default/scenes/reaction-burst";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/**
 * The stream never settles, so every audit sample catches a different set of
 * reactions mid-climb and no exit is needed. The colour discs carry the
 * glyphs, so the picture needs no scrim.
 */
export const ReactionBurstPreview: React.FC = () => (
  <AbsoluteFill>
    <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <ReactionBurst align="right" ratePerSecond={8} />
  </AbsoluteFill>
);
