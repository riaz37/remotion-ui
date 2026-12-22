"use client";

import { MediaFrame } from "../../registry/bases/default/scenes/media-frame";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The leaves part from 0.35s, so frame 18 is mid-open; frame 60 holds under
 * the push, and `holdSeconds={3.57}` closes them across frame 117 of 130.
 */
export const MediaFramePreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <MediaFrame src={DEMO_PHOTO_SRC} eyebrow="Chapter 02" title="Product tour" caption="Frame the product in one glance" holdSeconds={3.57} />
  </ScenePreviewPlate>
);
