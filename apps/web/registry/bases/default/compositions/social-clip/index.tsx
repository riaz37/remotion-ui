import type { Caption } from "@remotion/captions";
import { AbsoluteFill } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { transitionFade } from "@/remotion/primitives/transition-fade";
import { DURATION } from "@/remotion/lib/motion-tokens";
import { AudiogramScene } from "@/remotion/scenes/audiogram-scene";
import { AutoFitTitle } from "@/remotion/scenes/auto-fit-title";
import { CaptionScene } from "@/remotion/scenes/caption-scene";
import { EndCard } from "@/remotion/scenes/end-card";
import { SAMPLE_AUDIO_SRC, SAMPLE_CAPTIONS } from "@/remotion/lib/sample-media";
import { useFramesAt30 } from "@/remotion/lib/timing";

/** One flat colour owns each scene; the accents are the ones that read on it. */
const COLORS = {
  bg: "#0B0B0A",
  hookBg: "#E04A16",
  hookAccent: "#EFB24A",
  bodyBg: "#F2F0EA",
  bodyAccent: "#E04A16",
  captionActive: "#EFB24A",
  endBg: "#0B0B0A",
  endAccent: "#35D3B5",
} as const;

const SCENE_DURATIONS = {
  hook: 60,
  body: 120,
  end: 60,
} as const;


export type SocialClipProps = {
  hookTitle?: string;
  hookSubtitle?: string;
  logoSrc?: string;
  audioSrc?: string;
  captions?: Caption[];
  podcastTitle?: string;
  ctaTitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
};

export const SocialClip: React.FC<SocialClipProps> = ({
  hookTitle = "This line stops the scroll",
  hookSubtitle = "Lead with the sharpest quote from the episode",
  logoSrc,
  audioSrc = SAMPLE_AUDIO_SRC,
  captions = SAMPLE_CAPTIONS,
  podcastTitle = "Weekly Brief",
  ctaTitle = "Hear the full episode",
  ctaLabel,
  ctaUrl,
}) => {
  const at = useFramesAt30();
  const FADE = transitionFade({ durationInFrames: at(DURATION.fast) });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.hook)}>
          <AutoFitTitle
            title={hookTitle}
            subtitle={hookSubtitle}
            logoSrc={logoSrc}
            accentColor={COLORS.hookAccent}
            backgroundColor={COLORS.hookBg}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.body)}>
          <AbsoluteFill>
            <AudiogramScene
              src={audioSrc}
              title={podcastTitle}
              logoSrc={logoSrc}
              backgroundColor={COLORS.bodyBg}
              accentColor={COLORS.bodyAccent}
            />
            <CaptionScene
              captions={captions}
              placement="lower-third"
              activeColor={COLORS.captionActive}
              durationInFrames={at(SCENE_DURATIONS.body)}
            />
          </AbsoluteFill>
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.end)}>
          <EndCard
            speed={1.4}
            title={ctaTitle}
            cta={ctaLabel}
            logoSrc={logoSrc}
            url={ctaUrl}
            backgroundColor={COLORS.endBg}
            accentColor={COLORS.endAccent}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
