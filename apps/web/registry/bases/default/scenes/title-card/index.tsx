import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  balanceLines,
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import {
  drift,
  EASING_CUT_IN,
  EASING_CUT_OUT,
  EASING_SETTLE,
  enterProgress,
} from "@/remotion/lib/timing";

export type TitleCardProps = {
  /** Headline. Newlines are honoured; otherwise it breaks where it sets largest. */
  title: string;
  /** Line that opens out of the cut once the headline is whole. */
  subtitle?: string;
  /** Small line in the top left corner: chapter, series, release. */
  eyebrow?: string;
  /** Small line in the top right corner: date, author, run time. */
  meta?: string;
  /** Characters per line. Omit to break the headline where it sets largest. */
  charsPerLine?: number;
  /** Overrides the theme's background. `transparent` works. */
  backgroundColor?: string;
  /** Colour of the eyebrow, where it reads on the background. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the card is red. */
  theme?: "dark" | "light";
  /**
   * Seconds before the halves pull apart again. Omit to hold, which is right
   * inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  fly: 0,
  flyFor: 0.5,
  stagger: 0.06,
  /** The halves stand almost in register, then shut. */
  snap: 0.62,
  snapFor: 0.16,
  small: 0.74,
  exitFor: 0.42,
} as const;

const LINE = 0.94;
/** Where a line is cut, as a share of its height: through the x-height. */
const CUT = 56;
/** How far out of register the halves wait, as a share of the width. */
const SLIP = 0.035;

type BodyProps = Required<Pick<TitleCardProps, "title" | "fontFamily" | "speed">> &
  Pick<
    TitleCardProps,
    "subtitle" | "eyebrow" | "meta" | "charsPerLine" | "accentColor" | "holdSeconds"
  > & { field: string; ground: string };

const TitleBody: React.FC<BodyProps> = ({
  title,
  subtitle,
  eyebrow,
  meta,
  charsPerLine,
  accentColor,
  field,
  ground,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const ink = inkOn(ground);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const pad = W * (portrait ? 0.06 : 0.035);
  const full = W * 0.92;
  const corners = Boolean(eyebrow || meta);
  const room = H * (subtitle ? 0.62 : 0.76) - (corners ? H * 0.06 : 0);
  const written = title.includes("\n")
    ? title.split("\n").map((line) => line.trim())
    : charsPerLine
      ? balanceLines(title, Math.ceil(title.length / charsPerLine), display)
      : undefined;
  const { lines, size } = written
    ? {
        lines: written,
        size: Math.min(
          H * 0.5,
          full / Math.max(0.01, ...written.map(display)),
          room / (written.length * LINE),
        ),
      }
    : fitBlock({
        text: title,
        maxWidth: full,
        maxHeight: room,
        maxSize: H * 0.5,
        maxLines: portrait ? 5 : 3,
        lineHeight: LINE,
        width: display,
      });

  const sub = fitBlock({
    text: subtitle ?? "",
    maxWidth: W * 0.86,
    maxHeight: H * 0.14,
    maxSize: Math.min(size * 0.4, Math.min(W, H) * 0.075),
    lineHeight: 1.2,
    width: label,
  });
  const cornerSize = Math.min(
    Math.min(W, H) * 0.05,
    (W - pad * 2 - W * 0.04) / Math.max(1, label(eyebrow ?? "") + label(meta ?? "")),
  );

  const small = enterProgress(t, T.small, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.22));
  /** Offset of a half, in widths. It flies in, waits, shuts, and leaves by the far side. */
  const offset = (i: number) => {
    const fly = enterProgress(t, T.fly + i * T.stagger, T.flyFor, EASING_CUT_IN);
    const snap = enterProgress(t, T.snap + i * 0.04, T.snapFor, EASING_CUT_OUT);
    return (1 - fly) * 1.05 + SLIP * (1 - snap) * fly - leaveProgress(t, holdSeconds, i * 0.04, T.exitFor) * 1.1;
  };

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: corners ? H * 0.05 : 0,
          scale: drift(frame - (T.small * fps) / speed, fps / speed, 0.01),
        }}
      >
        {lines.map((line, i) => {
          const x = offset(i) * W * (i % 2 === 0 ? -1 : 1);
          const halves = x === 0 ? [undefined] : [`0 0 ${100 - CUT}% 0`, `${CUT}% 0 0 0`];
          return (
            <div
              key={`${line}-${i}`}
              style={{
                position: "relative",
                width: W,
                height: size * LINE,
                fontSize: size,
                fontWeight: 800,
                lineHeight: `${size * LINE}px`,
                letterSpacing: `${POSTER_TRACKING}em`,
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              {halves.map((cut, half) => (
                <div
                  key={half}
                  style={{
                    position: "absolute",
                    // Room for ascenders and descenders outside the line box.
                    inset: "-25% 0",
                    padding: `${size * LINE * 0.25}px 0`,
                    clipPath: cut ? `inset(${cut})` : undefined,
                    transform: `translateX(${half === 0 ? x : -x}px)`,
                  }}
                >
                  {line}
                </div>
              ))}
            </div>
          );
        })}
        {subtitle ? (
          <div
            style={{
              marginTop: H * 0.035,
              fontSize: sub.size,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: "-0.025em",
              textAlign: "center",
              whiteSpace: "nowrap",
              clipPath: `inset(${(1 - small) * 50}% 0)`,
            }}
          >
            {sub.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
      </AbsoluteFill>
      {corners ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            right: pad,
            top: H * (portrait ? 0.05 : 0.055),
            display: "flex",
            justifyContent: "space-between",
            fontSize: cornerSize,
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacing: "-0.025em",
            whiteSpace: "nowrap",
            clipPath: `inset(${(1 - small) * 50}% 0)`,
          }}
        >
          <span style={{ color: readableOn(ground, accentColor ?? ink) }}>{eyebrow}</span>
          <span style={{ color: mixColor(ink, ground, 0.12) }}>{meta}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * A headline cut in two. The top and bottom halves of every line fly in from
 * opposite sides, stand a hair out of register, then shut into whole letters,
 * and the subtitle opens out of the same cut.
 */
export const TitleCard: React.FC<TitleCardProps> = ({
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.red);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 1.15],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.7] as const]),
      ]}
    >
      <TitleBody {...rest} {...{ field, fontFamily, holdSeconds, speed }} ground={groundOf(field, theme)} />
    </PosterFrame>
  );
};
