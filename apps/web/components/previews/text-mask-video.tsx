"use client";

import { staticFile } from "remotion";
import { TextMaskVideo } from "../../registry/bases/default/primitives/text-mask-video";
import { DEMO_FOOTAGE_PATH } from "@/lib/demo-assets";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * The audit samples at 15% / 50% / 90% of the window (frames 18, 60 and 108 on
 * the 120-frame default). The wipe runs frames 2–46 for the first sample, the
 * footage keeps drifting behind the letters for the second, and the wipe
 * unwinds from frame 96 for the third. Not earlier: opacity is gone 70% of the
 * way through an exit, and an exit at 88 left frame 108 completely blank.
 *
 * The source is a real `.mp4` rather than a still: this is the one component
 * whose whole claim is that a *video* plays inside the letterforms, and a
 * gradient preview would never exercise the `OffthreadVideo` path that a render
 * actually takes.
 */
export const TextMaskVideoPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms" padding={72}>
      <TextMaskVideo
        text={"IN\nMOTION"}
        src={staticFile(DEMO_FOOTAGE_PATH)}
        media="video"
        fontSize={172}
        fontWeight={900}
        letterSpacing={-4}
        reveal="left"
        delayInFrames={f30(2)}
        durationInFrames={f30(44)}
        exitAtInFrames={f30(96)}
        exitInFrames={f30(26)}
      />
    </PreviewFrame>
  );
};
