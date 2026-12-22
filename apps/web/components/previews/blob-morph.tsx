"use client";

import { BlobMorph } from "../../registry/bases/default/primitives/blob-morph";
import { PreviewFrame } from "./preview-frame";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/**
 * No entrance and no exit: the blob travels its ring of shapes on a 96-frame
 * period, so frames 18 / 60 / 108 all land on different geometry. See
 * docs-internal/preview-audit-rubric.md.
 */
export const BlobMorphPreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <PreviewFrame lane="vectors">
      <BlobMorph size={320} periodInFrames={f30(96)} />
    </PreviewFrame>
  );
};
