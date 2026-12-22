"use client";

import { Counter } from "../../registry/bases/default/primitives/counter";
import { DEMO_METRICS } from "@/lib/demo-assets";
import { MetricPanel, PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const views = DEMO_METRICS[0];

export const CounterPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="signals">
      <MetricPanel
        label={views.label}
        value={
          <Counter
            from={0}
            to={views.value}
            roll
            delayInFrames={f30(8)}
            durationInFrames={f30(64)}
            fontSize={92}
            fontWeight={600}
          />
        }
        delta={`${views.delta} on last quarter`}
      />
    </PreviewFrame>
  );
};
