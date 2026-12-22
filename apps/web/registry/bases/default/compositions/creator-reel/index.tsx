import type { Caption } from "@remotion/captions";
import { AbsoluteFill } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { transitionFade } from "@/remotion/primitives/transition-fade";
import { DURATION } from "@/remotion/lib/motion-tokens";
import { AutoFitTitle } from "@/remotion/scenes/auto-fit-title";
import { BRollStack, type BRollItem } from "@/remotion/scenes/b-roll-stack";
import { CaptionScene } from "@/remotion/scenes/caption-scene";
import { CommentCallout } from "@/remotion/scenes/comment-callout";
import { EndCard } from "@/remotion/scenes/end-card";
import {
  TalkingHeadLayout,
  type TalkingHeadLayoutProps,
} from "@/remotion/scenes/talking-head-layout";
import {
  SAMPLE_STILL_ALT_SRC,
  SAMPLE_STILL_SRC,
  SAMPLE_STILL_THIRD_SRC,
} from "@/remotion/lib/sample-media";
import { useFramesAt30 } from "@/remotion/lib/timing";

/** Sample deck so the out-of-the-box preview doesn't render an empty stack. */
const DEFAULT_B_ROLL_ITEMS: BRollItem[] = [
  {
    src: SAMPLE_STILL_SRC,
    title: "Script",
    caption: "Outline the hook and the proof beat",
  },
  {
    src: SAMPLE_STILL_ALT_SRC,
    title: "Record",
    caption: "One take, framed for the talking head",
  },
  {
    src: SAMPLE_STILL_THIRD_SRC,
    title: "Publish",
    caption: "Cut, caption, and ship the clip",
  },
];

/** One flat colour owns each scene; the accents are the ones that read on it. */
const COLORS = {
  bg: "#0B0B0A",
  hookBg: "#E04A16",
  hookAccent: "#EFB24A",
  talkBg: "#F2F0EA",
  talkAccent: "#E04A16",
  captionActive: "#EFB24A",
  commentBg: "#F2F0EA",
  commentAccent: "#EFB24A",
  bRollBg: "#0B0B0A",
  bRollAccent: "#E04A16",
  endBg: "#E04A16",
  endAccent: "#EFB24A",
} as const;

const SCENE_DURATIONS = {
  hook: 68,
  talkingHead: 128,
  comment: 84,
  bRoll: 96,
  end: 62,
} as const;


export type CreatorReelProps = {
  hookHeadline?: string;
  hookSubtitle?: string;
  mediaSrc?: string;
  mediaFit?: TalkingHeadLayoutProps["fit"];
  audioSrc?: string;
  captions?: Caption[];
  comment?: string;
  author?: string;
  handle?: string;
  bRollItems?: BRollItem[];
  bRollTitle?: string;
  bRollKicker?: string;
  ctaTitle?: string;
  ctaLabel?: string;
  accentColor?: string;
  talkingHeadEyebrow?: string;
  talkingHeadTitle?: string;
};

export const CreatorReel: React.FC<CreatorReelProps> = ({
  hookHeadline = "Make the first second count",
  hookSubtitle = "Hook viewers before they scroll",
  mediaSrc,
  mediaFit = "cover",
  audioSrc,
  captions,
  comment = "Can you break down how you built that transition?",
  author = "Alex Chen",
  handle = "@alexchen",
  bRollItems = DEFAULT_B_ROLL_ITEMS,
  bRollTitle = "Script → Record → Publish",
  bRollKicker = "Proof beats",
  ctaTitle = "Install compositions as source",
  ctaLabel,
  accentColor = COLORS.hookAccent,
  talkingHeadEyebrow = "Creator workflow",
  talkingHeadTitle = "Clip the sharpest moment",
}) => {
  const at = useFramesAt30();
  const FADE = transitionFade({ durationInFrames: at(DURATION.fast) });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.hook)}>
          <AutoFitTitle
            title={hookHeadline}
            subtitle={hookSubtitle}
            accentColor={accentColor}
            backgroundColor={COLORS.hookBg}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.talkingHead)}>
          <AbsoluteFill>
            <TalkingHeadLayout
              mediaSrc={mediaSrc}
              fit={mediaFit}
              audioSrc={audioSrc}
              eyebrow={talkingHeadEyebrow}
              title={talkingHeadTitle}
              accentColor={COLORS.talkAccent}
              backgroundColor={COLORS.talkBg}
              speed={1.35}
            />
            {captions && captions.length > 0 ? (
              <CaptionScene
                captions={captions}
                placement="lower-third"
                activeColor={COLORS.captionActive}
                durationInFrames={at(SCENE_DURATIONS.talkingHead)}
              />
            ) : null}
          </AbsoluteFill>
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.comment)}>
          <CommentCallout
            body={comment}
            author={author}
            handle={handle}
            accentColor={COLORS.commentAccent}
            backgroundColor={COLORS.commentBg}
            speed={1.7}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.bRoll)}>
          <BRollStack
            items={bRollItems}
            kicker={bRollKicker}
            title={bRollTitle}
            // The pile has to take every shot inside a 96-frame window.
            shotSeconds={0.9}
            speed={1.5}
            accentColor={COLORS.bRollAccent}
            backgroundColor={COLORS.bRollBg}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.end)}>
          <EndCard
            speed={1.4}
            title={ctaTitle}
            cta={ctaLabel}
            backgroundColor={COLORS.endBg}
            accentColor={COLORS.endAccent}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
