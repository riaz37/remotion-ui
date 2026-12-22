"use client";

import { SlideLeft } from "../../registry/bases/default/primitives/slide-left";
import { DEMO_COPY } from "@/lib/demo-assets";
import { PreviewFrame, PreviewGhostStack, ProductCard } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const Card: React.FC = () => (
  <ProductCard
    kicker={DEMO_COPY.productLaunch.subtitle}
    title={DEMO_COPY.productLaunch.title}
    detail={DEMO_COPY.tutorial.calloutSubtitle}
  />
);

export const SlideLeftPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms">
      <PreviewGhostStack ghost={<Card />}>
        <SlideLeft delayInFrames={f30(6)} durationInFrames={f30(30)} exit>
          <Card />
        </SlideLeft>
      </PreviewGhostStack>
    </PreviewFrame>
  );
};
