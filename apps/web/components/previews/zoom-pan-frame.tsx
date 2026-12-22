"use client";

import { ZoomPanFrame } from "../../registry/bases/default/scenes/zoom-pan-frame";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/** The marks land at 70% of the move and `holdSeconds={3.87}` opens them across frame 126 of 140. */
export const ZoomPanFramePreview: React.FC = () => (
  <ZoomPanFrame src={DEMO_PHOTO_SRC} from={{ x: 0.5, y: 0.5, scale: 1.02 }} to={{ x: 0.58, y: 0.62, scale: 1.5 }} label="Lake shore · 06:12" holdSeconds={3.87} />
);
