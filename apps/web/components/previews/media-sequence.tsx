"use client";

import { MediaSequence } from "../../registry/bases/default/scenes/media-sequence";
import { DEMO_MEDIA_ALT_PLAIN_SRC, DEMO_MEDIA_PLAIN_SRC, DEMO_PHOTO_SRC } from "@/lib/demo-assets";
import { useFramesAt30 } from "../../registry/bases/default/lib/timing";

/** Three 70-frame shots fill the 210-frame window; slabs cross at 0, 2.3s and 4.7s. */
export const MediaSequencePreview: React.FC = () => {
  const f30 = useFramesAt30();
  return (
    <MediaSequence
      defaultDurationInFrames={f30(70)}
      items={[
        { src: DEMO_PHOTO_SRC, title: "Golden hour", caption: "Shot on location" },
        { src: DEMO_MEDIA_PLAIN_SRC, title: "Dashboard overview", caption: "Frame the product in one glance" },
        { src: DEMO_MEDIA_ALT_PLAIN_SRC, title: "Creator cut", caption: "Hold on the outcome" },
      ]}
    />
  );
};
