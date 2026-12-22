"use client";

import { Sequence, useVideoConfig } from "remotion";
import { TalkingHeadLayout } from "../../registry/bases/default/scenes/talking-head-layout";
import { DEMO_SPEAKER_SRC } from "@/lib/demo-assets";
import { useDemoAudioSrc } from "@/lib/demo-assets-audio";

/**
 * The Sequence premounts a second ahead so the still and the audio are ready
 * on the first frame. `holdSeconds={5.5}` slides the text back across frame
 * 175 of the 195-frame window.
 */
export const TalkingHeadLayoutPreview: React.FC = () => {
  const { fps } = useVideoConfig();
  const audioSrc = useDemoAudioSrc();
  if (!audioSrc) return null;
  return (
    <Sequence from={0} premountFor={fps}>
      <TalkingHeadLayout
        mediaSrc={DEMO_SPEAKER_SRC}
        audioSrc={audioSrc}
        eyebrow="On camera"
        title="Maya Okonkwo"
        subtitle="Founder, Northlight Studio"
        captions={["Keep the speaker readable.", "Reserve the lower frame for captions."]}
        holdSeconds={5.5}
      />
    </Sequence>
  );
};
