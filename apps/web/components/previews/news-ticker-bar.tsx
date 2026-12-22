"use client";

import { AbsoluteFill, Img } from "remotion";
import { NewsTickerBar } from "../../registry/bases/default/scenes/news-ticker-bar";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/**
 * Over a picture, since the bar is transparent around itself. `holdSeconds`
 * puts the 90% sample (frame 108 of 120 = 3.6s) inside the exit sweep.
 */
export const NewsTickerBarPreview: React.FC = () => (
  <AbsoluteFill>
    <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <NewsTickerBar
      flag="Breaking"
      headlines={[
        "Registry crosses 165 components",
        "CLI adds batch install",
        "Render farm cuts queue times by half",
      ]}
      strapline="Live from the RemotionUI newsroom"
      timestamp="21:04"
      holdSeconds={3.27}
    />
  </AbsoluteFill>
);
