"use client";

import { OrbitMotion } from "../../registry/bases/default/primitives/orbit-motion";
import { PreviewFrame } from "./preview-frame";
import { PREVIEW_RADIUS, usePreviewStage } from "./preview-stage";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

const SATELLITES = ["Scenes", "Atoms", "Cuts", "Blocks"];

const Chip: React.FC<{ label: string }> = ({ label }) => {
  const tokens = usePreviewStage();

  return (
    <div
      style={{
        padding: "16px 28px",
        borderRadius: PREVIEW_RADIUS.pill,
        background: "rgba(255,255,255,0.07)",
        border: "1px solid rgba(255,255,255,0.16)",
        color: tokens.ink,
        fontSize: 28,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </div>
  );
};

const Hub: React.FC = () => (
  <div
    style={{
      width: 168,
      height: 168,
      borderRadius: "50%",
      display: "grid",
      placeItems: "center",
      background: "rgba(232,184,109,0.14)",
      border: "1px solid rgba(232,184,109,0.5)",
      color: "#e8b86d",
      fontSize: 30,
      fontWeight: 600,
    }}
  >
    Registry
  </div>
);

/**
 * A 70-frame revolution. Four evenly spaced satellites would repeat every
 * quarter turn (17.5 frames), which is the number the audit's 42 and 48-frame
 * gaps would have to miss, so the satellites carry different labels. Naming
 * them removes the rotational symmetry entirely and the three samples cannot
 * read as the same frame.
 */
export const OrbitMotionPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="atoms" padding={0}>
      <OrbitMotion
        periodInFrames={f30(70)}
        radiusX={288}
        radiusY={104}
        tilt={-14}
        depth={0.3}
        depthFade={0.42}
        showPath
        center={<Hub />}
      >
        {SATELLITES.map((label) => (
          <Chip key={label} label={label} />
        ))}
      </OrbitMotion>
    </PreviewFrame>
  );
};
