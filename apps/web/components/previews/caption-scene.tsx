"use client";

import { AbsoluteFill, Img } from "remotion";
import { CaptionScene } from "../../registry/bases/default/scenes/caption-scene";
import { DEMO_CAPTIONS, DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/** Captions are an overlay, so the preview lays them over a picture. The transcript loops. */
export const CaptionScenePreview: React.FC = () => (
  <AbsoluteFill>
    <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <CaptionScene captions={DEMO_CAPTIONS} />
  </AbsoluteFill>
);
