"use client";

import { AbsoluteFill, Img } from "remotion";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";
import { PollOverlay } from "../../registry/bases/default/scenes/poll-overlay";
import { PreviewFrame } from "./preview-frame";

export const PollOverlayPreview: React.FC = () => (
  <PreviewFrame lane="blocks" padding={0}>
    <AbsoluteFill>
      <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </AbsoluteFill>
    <PollOverlay
      badge="Audience poll"
      question="Which should we build next?"
      options={[
        { label: "Timeline editor", votes: 412 },
        { label: "Batch renders", votes: 268 },
        { label: "Team presets", votes: 143 },
      ]}
      totalLabel="823 votes, closes in 2m"
      holdSeconds={3.45}
    />
  </PreviewFrame>
);
