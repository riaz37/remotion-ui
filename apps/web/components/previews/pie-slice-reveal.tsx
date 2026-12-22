"use client";

import { PieSliceReveal } from "../../registry/bases/default/primitives/pie-slice-reveal";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const SLICES = [
  { label: "Pro", value: 44 },
  { label: "Team", value: 26 },
  { label: "Free", value: 18 },
  { label: "Trial", value: 12 },
];

/**
 * Samples land at frames 18, 60 and 108. Four sweeps of 30 frames on an
 * 18-frame stagger run from frame 8 to frame 92, so no sample sits on a settled
 * pie, and the fan-out exit at 96 carries the tail.
 */
export const PieSliceRevealPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="signals" padding={72}>
      <PieSliceReveal
        slices={SLICES}
        size={360}
        delayInFrames={f30(8)}
        durationInFrames={f30(30)}
        staggerInFrames={f30(18)}
        exitAtInFrames={f30(96)}
      />
    </PreviewFrame>
  );
};
