"use client";

import { DonutChart } from "../../registry/bases/default/primitives/donut-chart";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const SEGMENTS = [
  { label: "Direct", value: 4820 },
  { label: "Search", value: 3140 },
  { label: "Social", value: 1960 },
  { label: "Referral", value: 880 },
];

/**
 * Samples land at frames 18, 60 and 108. The stagger spreads four sweeps from
 * frame 6 to frame 88, so the first sample catches the opening slice mid-draw,
 * the middle one lands between the third and fourth, and the exit at 96 keeps
 * the tail moving.
 */
export const DonutChartPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="signals" padding={72}>
      <DonutChart
        segments={SEGMENTS}
        size={340}
        totalLabel="Sessions"
        delayInFrames={f30(6)}
        durationInFrames={f30(34)}
        staggerInFrames={f30(16)}
        exitAtInFrames={f30(96)}
      />
    </PreviewFrame>
  );
};
