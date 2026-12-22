"use client";

import { StrokeToFillText } from "../../registry/bases/default/primitives/stroke-to-fill-text";
import { DEMO_COPY } from "@/lib/demo-assets";
import { PreviewFrame } from "./preview-frame";
import { usePreviewStage } from "./preview-stage";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * The audit samples at 15% / 50% / 90% of the window (frames 18, 60 and 108 on
 * the 120-frame default). The flood is deliberately slow: a 5-frame stagger
 * carries it across the line from frame 2 to frame 121, so all three samples
 * catch a different letter mid-fill. There is no exit here on purpose: the
 * entrance itself is still running at the last sample.
 */
const stage = {
  display: "grid",
  placeItems: "center",
  width: "100%",
  textAlign: "center" as const,
};

export const StrokeToFillTextPreview: React.FC = () => {
  const f30 = useFramesAt30();
  const tokens = usePreviewStage();

  return (
    <PreviewFrame lane="atoms" padding={72}>
      <div style={stage}>
        <StrokeToFillText
          text={DEMO_COPY.podcast.title}
          delayInFrames={f30(2)}
          staggerInFrames={f30(5)}
          durationInFrames={f30(24)}
          strokeWidth={2.5}
          strokeColor={tokens.accent}
          fillColor={tokens.ink}
          direction="up"
          fontSize={72}
        />
      </div>
    </PreviewFrame>
  );
};
