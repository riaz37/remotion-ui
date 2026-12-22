"use client";

import { SplitTextChars } from "../../registry/bases/default/primitives/split-text-chars";
import { DEMO_COPY } from "@/lib/demo-assets";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * Preview timing convention (see `text-effects-previews.tsx`).
 *
 * The audit samples at 15% / 50% / 90% of the window (frames 18, 60 and 108 on
 * the 120-frame default). A stagger left on its own defaults finishes long
 * before frame 18 and all three samples land on settled type, which reads as a
 * still image. The stagger here runs frames 2-64 so the line is half-arrived at
 * the first sample and whole at the second, and the exit wave starts at 90 so
 * it is mid-departure at the third.
 */

/** Text primitives render a bare inline `<span>`: the layout is the preview's. */
const stage = {
  display: "grid",
  placeItems: "center",
  width: "100%",
  textAlign: "center" as const,
};

export const SplitTextCharsPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms" padding={72}>
      <div style={stage}>
        <SplitTextChars
          text={DEMO_COPY.productLaunch.featureTitle}
          mode="chars"
          order="start"
          effect="fade-up"
          delayInFrames={f30(2)}
          staggerInFrames={f30(2)}
          durationInFrames={f30(22)}
          exitAtInFrames={f30(90)}
          exitInFrames={f30(20)}
          exitStaggerInFrames={f30(1)}
          fontSize={64}
        />
      </div>
    </PreviewFrame>
  );
};
