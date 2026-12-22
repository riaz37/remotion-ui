"use client";

import { GaugeDial } from "../../registry/bases/default/primitives/gauge-dial";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * Samples land at frames 18, 60 and 108. The sweep runs from frame 10 to 80:
 * the needle is roughly half way round at the first sample and nearly home at
 * the second, and the power-down at 96 unwinds it again for the third.
 */
export const GaugeDialPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="signals" padding={72}>
      <GaugeDial
        value={78}
        label="Render budget"
        unit="%"
        size={380}
        delayInFrames={f30(10)}
        durationInFrames={f30(70)}
        exitAtInFrames={f30(96)}
      />
    </PreviewFrame>
  );
};
