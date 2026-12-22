"use client";

import { CursorPath } from "../../registry/bases/default/primitives/cursor-path";
import { DEMO_PALETTE } from "@/lib/demo-assets";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/** Waypoints in the 960x540 preview composition, kept inside the safe area. */
const ROUTE = [
  { x: 110, y: 430 },
  { x: 300, y: 180 },
  { x: 560, y: 330 },
  { x: 830, y: 120 },
];

export const CursorPathPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="vectors" padding={0}>
      <CursorPath
        points={ROUTE}
        color={DEMO_PALETTE.phosphor}
        durationInFrames={f30(100)}
        size={40}
        clickAt={[1, 3]}
      />
    </PreviewFrame>
  );
};
