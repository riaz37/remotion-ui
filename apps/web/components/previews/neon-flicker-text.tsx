"use client";

import { NeonFlickerText } from "../../registry/bases/default/primitives/neon-flicker-text";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * The audit samples at 15% / 50% / 90% of the window (frames 18, 60 and 108 on
 * the 120-frame default). A 5-frame stagger keeps tubes striking until frame ~85,
 * so the first two samples are both mid-ignition, and the sign cuts out again
 * from frame 92 so the third catches it dying. The hum and the stutter alone
 * measured as a still tail against the audit: a settled sign is nearly a PNG,
 * so the preview does not end on one.
 */
const stage = {
  display: "grid",
  placeItems: "center",
  width: "100%",
  textAlign: "center" as const,
};

export const NeonFlickerTextPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms" padding={72}>
      <div style={stage}>
        <NeonFlickerText
          text="Open all night"
          order="random"
          seed={4}
          delayInFrames={f30(2)}
          staggerInFrames={f30(5)}
          durationInFrames={f30(22)}
          exitAtInFrames={f30(92)}
          exitInFrames={f30(22)}
          exitStaggerInFrames={f30(1)}
          glowColor="#f472b6"
          glowSize={30}
          fontSize={88}
          fontWeight={700}
        />
      </div>
    </PreviewFrame>
  );
};
