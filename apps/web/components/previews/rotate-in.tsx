"use client";

import { RotateIn } from "../../registry/bases/default/primitives/rotate-in";
import { DEMO_COPY } from "@/lib/demo-assets";
import { PreviewFrame, PreviewGhostStack, ProductCard } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const Card: React.FC = () => (
  <ProductCard
    kicker={DEMO_COPY.productLaunch.featureTitle}
    title={DEMO_COPY.productLaunch.featureItems[0]}
    detail={DEMO_COPY.productLaunch.featureItems[1]}
  />
);

export const RotateInPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms">
      <PreviewGhostStack ghost={<Card />}>
        <RotateIn
          delayInFrames={f30(6)}
          durationInFrames={f30(32)}
          axis="x"
          degrees={-24}
          origin="bottom"
          exit
        >
          <Card />
        </RotateIn>
      </PreviewGhostStack>
    </PreviewFrame>
  );
};
