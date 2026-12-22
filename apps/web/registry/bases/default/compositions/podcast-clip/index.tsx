import type { Caption } from "@remotion/captions";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { transitionFade } from "@/remotion/primitives/transition-fade";
import { AudioPulse } from "@/remotion/primitives/audio-pulse";
import { FadeIn } from "@/remotion/primitives/fade-in";
import { WaveformLine } from "@/remotion/primitives/waveform-line";
import { getSafeAreaPadding, scaleFont } from "@/remotion/lib/layout";
import { DURATION } from "@/remotion/lib/motion-tokens";
import { CaptionScene } from "@/remotion/scenes/caption-scene";
import { EndCard } from "@/remotion/scenes/end-card";
import { POSTER_FONT } from "@/remotion/lib/poster";
import { useFramesAt30 } from "@/remotion/lib/timing";

/** Display face for the intro and studio cards. */
const fontFamily = POSTER_FONT;

/** One flat colour owns each card; the accents are the ones that read on it. */
const COLORS = {
  bg: "#0B0B0A",
  introBg: "#E04A16",
  accent: "#EFB24A",
  accentSoft: "#0B0B0A",
  studioBg: "#0B0B0A",
  waveform: "#EFB24A",
  quoteBg: "#0B0B0A",
  endBg: "#E04A16",
  endAccent: "#EFB24A",
  muted: "#F2F0EA",
} as const;


/**
 * Beat order: intro → caption → studio → end card.
 *
 * The caption beat sits *second*, and keeps the longer 110-frame slot, because
 * the 15/50/90% preview samples otherwise never land on it: with the caption
 * third, the 50% sample fell inside the fade into the studio beat. With this
 * order the samples land at frames 44 (intro), 147 (caption) and 264 (end card).
 *
 * Duration math: 70 + 110 + 90 + 60 − 3 × 12 (fade) = 294.
 * Mirrored in `lib/preview-config.ts` and `registry.json`.
 */
const SCENE_DURATIONS = {
  intro: 70,
  caption: 110,
  studio: 90,
  end: 60,
} as const;

// Placeholder audio and captions so the clip renders right after `add`.
// Swap in your own episode audio and its transcript.
const DEFAULT_AUDIO_SRC = "https://remotionui.com/media/demo-loop.wav";

const DEFAULT_CAPTIONS: Caption[] = [
  { text: " Clip", startMs: 0, endMs: 400, timestampMs: 0, confidence: 1 },
  { text: " the", startMs: 400, endMs: 600, timestampMs: 400, confidence: 1 },
  { text: " moment", startMs: 600, endMs: 1100, timestampMs: 600, confidence: 1 },
  { text: " worth", startMs: 1100, endMs: 1500, timestampMs: 1100, confidence: 1 },
  { text: " sharing.", startMs: 1500, endMs: 2200, timestampMs: 1500, confidence: 1 },
];

export type PodcastClipProps = {
  audioSrc?: string;
  captions?: Caption[];
  title?: string;
  subtitle?: string;
  showName?: string;
  ctaTitle?: string;
  ctaLabel?: string;
};

const PodcastIntro: React.FC<{
  title: string;
  subtitle: string;
  audioSrc: string;
}> = ({ title, subtitle, audioSrc }) => {
  const { width, height } = useVideoConfig();
  const at = useFramesAt30();
  const safeArea = getSafeAreaPadding({ width, height });
  const pulseSize = scaleFont(280, width);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.introBg,
        ...safeArea,
        fontFamily,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: scaleFont(36, width),
      }}
    >
      <FadeIn durationInFrames={at(DURATION.fast)}>
        <AudioPulse src={audioSrc} size={pulseSize} color={COLORS.accent} ringCount={4} />
      </FadeIn>
      <FadeIn delayInFrames={at(DURATION.fast)} durationInFrames={at(DURATION.fast)}>
        <div style={{ textAlign: "center", maxWidth: width * 0.72 }}>
          <p
            style={{
              margin: 0,
              color: COLORS.accentSoft,
              fontSize: scaleFont(34, width),
              fontWeight: 700,
            }}
          >
            Podcast clip
          </p>
          <div
            style={{
              margin: `${scaleFont(16, width)}px 0 0`,
              color: "#fafafa",
              fontSize: scaleFont(104, width),
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </div>
          <p
            style={{
              margin: `${scaleFont(18, width)}px 0 0`,
              color: COLORS.muted,
              fontSize: scaleFont(40, width),
              lineHeight: 1.35,
            }}
          >
            {subtitle}
          </p>
        </div>
      </FadeIn>
    </AbsoluteFill>
  );
};

/**
 * The studio frame: show header, a centre slot, and the waveform along the
 * foot. The caption beat reuses it with the caption laid over the whole frame
 * — captions on a bare plate left ~85% of a 1080×1920 frame empty. The caption
 * scene places words in frame coordinates, so it is an overlay rather than a
 * child of the centre slot (inside the slot it landed on the waveform).
 */
const PodcastStudio: React.FC<{
  audioSrc: string;
  showName: string;
  episodeTitle: string;
  /** Full-frame layer shown instead of the audio pulse. */
  overlay?: React.ReactNode;
}> = ({ audioSrc, showName, episodeTitle, overlay }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const at = useFramesAt30();
  const safeArea = getSafeAreaPadding({ width, height });
  // The pulse was ~90px in a 540-wide frame and left the middle of the clip
  // empty; 1.8× fills the mid band. The waveform is inset so it terminates
  // inside the frame instead of running off both edges.
  const pulseSize = scaleFont(360, width);
  const waveformInset = scaleFont(48, width);
  const breathe = 1 + Math.sin((frame * 30) / fps / 14) * 0.04;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.studioBg,
        ...safeArea,
        fontFamily,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <FadeIn durationInFrames={at(DURATION.fast)}>
        <div style={{ paddingTop: scaleFont(12, width) }}>
          <p
            style={{
              margin: 0,
              color: COLORS.accent,
              fontSize: scaleFont(34, width),
              fontWeight: 700,
            }}
          >
            {showName}
          </p>
          <h2
            style={{
              margin: `${scaleFont(10, width)}px 0 0`,
              color: "#fafafa",
              fontSize: scaleFont(76, width),
              fontWeight: 800,
              lineHeight: 1.08,
              maxWidth: width * 0.78,
            }}
          >
            {episodeTitle}
          </h2>
        </div>
      </FadeIn>

      <div
        style={{
          flex: 1,
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: overlay ? undefined : `${breathe}`,
        }}
      >
        {overlay ? null : (
          <AudioPulse
            src={audioSrc}
            size={pulseSize}
            color={COLORS.accent}
            ringCount={3}
          />
        )}
      </div>

      <div
        style={{
          paddingBottom: scaleFont(8, width),
          paddingLeft: waveformInset,
          paddingRight: waveformInset,
        }}
      >
        <WaveformLine
          src={audioSrc}
          width={
            width -
            safeArea.paddingLeft -
            safeArea.paddingRight -
            waveformInset * 2
          }
          height={scaleFont(216, height)}
          strokeColor={COLORS.waveform}
          /* The default knocked-back muted colour rendered the unplayed tail as
           * a near-black slab against the dark stage — it read as a broken
           * block rather than as the rest of the waveform. */
          mutedStrokeColor="rgba(245,158,11,0.40)"
          strokeWidth={3}
          mirror
        />
      </div>
      {overlay}
    </AbsoluteFill>
  );
};

export const PodcastClip: React.FC<PodcastClipProps> = ({
  audioSrc = DEFAULT_AUDIO_SRC,
  captions = DEFAULT_CAPTIONS,
  title = "The moment worth sharing",
  subtitle = "Pull one quote into a vertical clip",
  showName = "Studio Sessions",
  ctaTitle,
  ctaLabel,
}) => {
  const at = useFramesAt30();
  const fade = transitionFade({ durationInFrames: at(DURATION.fast) });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.intro)}>
          <PodcastIntro title={title} subtitle={subtitle} audioSrc={audioSrc} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...fade} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.caption)}>
          <PodcastStudio
            audioSrc={audioSrc}
            showName={showName}
            episodeTitle={title}
            overlay={
              <CaptionScene
                captions={captions}
                placement="center"
                backgroundColor="transparent"
                activeColor={COLORS.accent}
                durationInFrames={at(SCENE_DURATIONS.caption)}
              />
            }
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...fade} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.studio)}>
          <PodcastStudio
            audioSrc={audioSrc}
            showName={showName}
            episodeTitle={title}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...fade} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.end)}>
          <EndCard
            title={ctaTitle ?? showName}
            cta={ctaLabel}
            backgroundColor={COLORS.endBg}
            accentColor={COLORS.endAccent}
            /* The end card's beat plan runs ~2.7s at speed 1, which does not fit
             * a 60-frame slot: the 90% sample landed while the button label was
             * still rising out of the pill and read as clipped type. */
            speed={1.6}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
