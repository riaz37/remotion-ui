"use client";

import { PathDraw } from "../../registry/bases/default/primitives/path-draw";
import { DEMO_LOGO_PATH, DEMO_PALETTE } from "@/lib/demo-assets";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/** Underline drawn after the mark, so the stagger is visible in the preview. */
const UNDERLINE_PATH = "M 48 196 L 148 196";

export const PathDrawPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="vectors">
      <PathDraw
        d={[DEMO_LOGO_PATH, UNDERLINE_PATH]}
        width={400}
        height={400}
        stroke={DEMO_PALETTE.phosphor}
        strokeWidth={6}
        durationInFrames={f30(78)}
        staggerInFrames={f30(16)}
      />
    </PreviewFrame>
  );
};
