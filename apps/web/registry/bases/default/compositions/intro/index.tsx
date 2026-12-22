import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FadeOut } from "@/remotion/primitives/fade-out";
import { DELAY, EASING } from "@/remotion/lib/motion-tokens";
import { useFramesAt30 } from "@/remotion/lib/timing";
import { TitleCard } from "@/remotion/scenes/title-card";
import { inkOn, POSTER, POSTER_FONT, POSTER_TRACKING } from "@/remotion/lib/poster";

/** A flat field; the accent is the one that reads on it. */
const COLORS = {
  bg: "#E04A16",
  accent: "#EFB24A",
  subtitle: "#0B0B0A",
} as const;

export type IntroProps = {
  title?: string;
  subtitle?: string;
  /** Chip above the headline — the chapter marker. */
  eyebrow?: string;
  /**
   * Second beat: what the chapter covers. The rail staggers in once the title
   * has stood up, so the window is two beats rather than one held card.
   */
  topics?: string[];
  backgroundColor?: string;
  accentColor?: string;
};

const DEFAULT_TOPICS = ["Install", "Compose", "Render"];

/**
 * Frame the rail starts arriving on, and the beat between its items. Timed so
 * the whole row is standing by the halfway mark — a rail caught mid-stagger
 * reads as one chip sitting off-centre rather than as a row.
 */
const RAIL_AT = 46;
const RAIL_STAGGER = 6;
const RAIL_FOR = 16;

/** Frames the closing fade takes, and the frame it starts on. */
const FADE_FOR = 30;
const FADE_AT = 120;

export const Intro: React.FC<IntroProps> = ({
  title = "Chapter open",
  subtitle = "Name the topic before the walkthrough begins",
  eyebrow = "Chapter 01",
  topics = DEFAULT_TOPICS,
  backgroundColor = COLORS.bg,
  accentColor = COLORS.accent,
}) => {
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const at = useFramesAt30();
  const premountFor = Math.round(fps * 0.5) + at(DELAY.short);
  const windowFrames = Number.isFinite(durationInFrames)
    ? durationInFrames
    : at(FADE_AT + FADE_FOR);

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
      }}
    >
      {/*
        One sequence, one fade. Mounting a second `<TitleCard>` from frame 120
        instead replays its entrance from frame 0 inside the fade — which is
        what made the subtitle disappear over the last second.
      */}
      <Sequence durationInFrames={windowFrames} premountFor={premountFor}>
        <FadeOut delayInFrames={at(FADE_AT)} durationInFrames={at(FADE_FOR)}>
          <AbsoluteFill>
            {/* The title fills its frame, so the rail gets a band of its own. */}
            <AbsoluteFill
              style={{
                scale: topics.length > 0 ? "0.84" : undefined,
                transformOrigin: "top",
              }}
            >
              <TitleCard
                title={title}
                subtitle={subtitle}
                eyebrow={eyebrow}
                backgroundColor="transparent"
                accentColor={accentColor}
              />
            </AbsoluteFill>
            <TopicRail
              topics={topics}
              accentColor={accentColor}
              unit={Math.min(width, height) / 540}
              ground={backgroundColor}
            />
          </AbsoluteFill>
        </FadeOut>
      </Sequence>
    </AbsoluteFill>
  );
};

const TopicRail: React.FC<{
  topics: string[];
  accentColor: string;
  unit: number;
  /** The field the rail sits on: its slabs take the opposite of it. */
  ground: string;
}> = ({ topics, accentColor, unit, ground }) => {
  const slab = inkOn(ground) === POSTER.ink ? POSTER.ink : POSTER.paper;
  const { fps } = useVideoConfig();
  // The rail timings above are 30 fps frames.
  const frame = (useCurrentFrame() * 30) / fps;

  if (topics.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 34 * unit,
        display: "flex",
        justifyContent: "center",
        gap: 14 * unit,
        fontFamily: POSTER_FONT,
      }}
    >
      {topics.map((topic, index) => {
        const at = RAIL_AT + index * RAIL_STAGGER;
        const enter = interpolate(frame, [at, at + RAIL_FOR], [0, 1], {
          easing: EASING.enter,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <div
            key={topic}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10 * unit,
              padding: `${8 * unit}px ${14 * unit}px`,
              background: slab,
              // Each slab unrolls from its left edge; nothing fades.
              clipPath: `inset(0 ${(1 - enter) * 100}% 0 0)`,
            }}
          >
            <span
              style={{
                color: inkOn(slab) === POSTER.ink ? POSTER.red : accentColor,
                fontSize: 26 * unit,
                fontWeight: 800,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span
              style={{
                color: inkOn(slab),
                fontSize: 26 * unit,
                fontWeight: 800,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {topic}
            </span>
          </div>
        );
      })}
    </div>
  );
};
