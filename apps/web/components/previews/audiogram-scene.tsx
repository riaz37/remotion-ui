"use client";

import { Audio } from "@remotion/media";
import { Sequence, useVideoConfig } from "remotion";
import { AudiogramScene } from "../../registry/bases/default/scenes/audiogram-scene";
import { DEMO_COPY, DEMO_LOGO_SRC } from "@/lib/demo-assets";
import { useDemoAudioSrc } from "@/lib/demo-assets-audio";

/** `premountFor` warms the decoder before the first frame; the skyline is the motion. */
export const AudiogramScenePreview: React.FC = () => {
  const { fps } = useVideoConfig();
  const audioSrc = useDemoAudioSrc();
  if (!audioSrc) return null;
  return (
    <>
      <Sequence from={0} premountFor={fps}>
        <Audio src={audioSrc} loop fallbackHtml5AudioProps={{ pauseWhenBuffering: true }} />
      </Sequence>
      <AudiogramScene src={audioSrc} title={DEMO_COPY.podcast.title} subtitle={DEMO_COPY.podcast.subtitle} logoSrc={DEMO_LOGO_SRC} />
    </>
  );
};
