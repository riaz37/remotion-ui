"use client";

import { BlurIn } from "../../registry/bases/default/primitives/blur-in";
import { DEMO_COPY } from "@/lib/demo-assets";
import { PreviewFrame, PreviewGhostStack, ProductCard } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const Card: React.FC = () => (
  <ProductCard
    kicker={DEMO_COPY.productLaunch.subtitle}
    title={DEMO_COPY.productLaunch.title}
    detail={DEMO_COPY.productLaunch.featureTitle}
  />
);

export const BlurInPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms">
      <PreviewGhostStack ghost={<Card />}>
        <BlurIn delayInFrames={f30(6)} durationInFrames={f30(30)} maxBlur={14} exit>
          <Card />
        </BlurIn>
      </PreviewGhostStack>
    </PreviewFrame>
  );
};
