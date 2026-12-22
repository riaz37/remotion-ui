"use client";

import { ScaleIn } from "../../registry/bases/default/primitives/scale-in";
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

export const ScaleInPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms">
      <PreviewGhostStack ghost={<Card />}>
        <ScaleIn delayInFrames={f30(6)} durationInFrames={f30(30)} from={0.9} exit>
          <Card />
        </ScaleIn>
      </PreviewGhostStack>
    </PreviewFrame>
  );
};
