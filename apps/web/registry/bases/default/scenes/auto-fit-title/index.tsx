import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  placeWords,
  type PlacedWord,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type AutoFitTitleProps = {
  /** Headline. Refitted to the frame each time a word is added. */
  title: string;
  subtitle?: string;
  logoSrc?: string;
  logoSize?: number;
  /** Ceiling for the fitted size, at a 1080-wide stage. Omit to fill the frame. */
  maxFontSize?: number;
  /** Floor for the fitted size, as far as the width of the frame allows. */
  minFontSize?: number;
  /** Colour of the newest word, where it reads on the background. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the title sits on teal. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
  /**
   * Seconds before the title outgrows the frame. Omit to hold. Inside a
   * `TransitionSeries`, set it so the exit finishes before the cut begins, or
   * two headlines are legible on top of each other.
   */
  holdSeconds?: number;
};

/** Beat plan in seconds. */
const T = {
  words: 0.04,
  /** Between words, shorter when there are many. */
  stagger: 0.2,
  wordsWithin: 1.3,
  refitFor: 0.34,
  exitFor: 0.42,
} as const;

const LINE = 0.95;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

type Fit = { lines: string[]; size: number; words: PlacedWord[] };

type BodyProps = Required<Pick<AutoFitTitleProps, "title" | "minFontSize" | "fontFamily" | "speed">> &
  Pick<
    AutoFitTitleProps,
    "subtitle" | "logoSrc" | "logoSize" | "maxFontSize" | "accentColor" | "holdSeconds"
  > & { field: string; ground: string };

const AutoFitBody: React.FC<BodyProps> = ({
  title,
  subtitle,
  logoSrc,
  logoSize,
  maxFontSize,
  minFontSize,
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
  const short = Math.min(W, H);
  const unit = short / 620;
  const ink = inkOn(ground);
  const display = (text: string) => textEm(text, fontFamily);
  const words = title.split(/\s+/).filter(Boolean);

  const sub = fitBlock({
    text: subtitle ?? "",
    maxWidth: W * 0.86,
    maxHeight: H * 0.13,
    maxSize: short * 0.066,
    lineHeight: 1.2,
    width: (text) => textEm(text, fontFamily, 600, -0.025),
  });
  const gap = H * 0.035;
  const logo = logoSrc ? (logoSize ?? short * 0.13) : 0;
  const before = logo ? logo + gap : 0;
  const after = subtitle ? sub.lines.length * sub.size * 1.2 + gap : 0;
  const boxWidth = W * 0.92;
  const boxHeight = H * 0.9 - before - after;

  const fit = (text: string) => {
    const block = fitBlock({
      text,
      maxWidth: boxWidth,
      maxHeight: boxHeight,
      maxSize: Math.min(maxFontSize ? maxFontSize * unit : Infinity, H * 0.75),
      maxLines: portrait ? 7 : 4,
      lineHeight: LINE,
      width: display,
    });
    const floor = Math.min(minFontSize * unit, boxWidth / Math.max(0.01, ...block.lines.map(display)));
    return { lines: block.lines, size: Math.max(block.size, floor) };
  };

  const stagger = Math.min(T.stagger, T.wordsWithin / Math.max(1, words.length));
  const landed = words.map((_, i) =>
    enterProgress(t, T.words + i * stagger, Math.max(T.refitFor, stagger), EASING_SETTLE),
  );
  const layouts = words.map((_, i): Fit => {
    const block = fit(words.slice(0, i + 1).join(" "));
    return { ...block, words: placeWords(block, LINE, display) };
  });
  /** Follow a value through every refit that has started. */
  const through = (read: (layout: Fit) => number, from: number) =>
    layouts.slice(from).reduce(
      (value, layout, i) => (i === 0 ? read(layout) : mix(value, read(layout), landed[from + i])),
      0,
    );
  const size = through((layout) => layout.size, 0);

  const done = T.words + Math.max(0, words.length - 1) * stagger + 0.16;
  const tail = enterProgress(t, done, 0.5, EASING_SETTLE);
  const last = layouts[layouts.length - 1];
  const finalHeight = last ? last.lines.length * LINE * last.size : 0;
  const top = (H - before - finalHeight - after) / 2;
  const centre = top + before + finalHeight / 2;
  const leaving = leaveProgress(t, holdSeconds, 0, T.exitFor);
  const hot = accentColor ? readableOn(ground, accentColor) : ink;

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: drift(frame - (done * fps) / speed, fps / speed, 0.009) * 34 ** leaving,
          opacity: 1 - enterProgress(leaving, 0.75, 0.25),
          transformOrigin: `50% ${centre}px`,
        }}
      >
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              position: "absolute",
              left: (W - logo) / 2,
              top,
              width: logo,
              height: logo,
              objectFit: "contain",
              scale: `${tail}`,
            }}
          />
        ) : null}

        {words.map((word, i) =>
          landed[i] > 0 ? (
            <div
              key={`${word}-${i}`}
              style={{
                position: "absolute",
                left: W / 2 + through((layout) => layout.words[i].x, i),
                top: centre + through((layout) => layout.words[i].y, i),
                fontSize: size,
                fontWeight: 800,
                lineHeight: LINE,
                letterSpacing: `${POSTER_TRACKING}em`,
                whiteSpace: "nowrap",
                color: i === words.length - 1 || (landed[i + 1] ?? 0) <= 0 ? hot : ink,
                transformOrigin: "left bottom",
                scale: `${i === 0 ? 1 : enterProgress(t, T.words + i * stagger, 0.22, EASING_CUT_IN)}`,
                clipPath: i === 0 && landed[0] < 1 ? `inset(${(1 - landed[0]) * 72 - 22}% -5%)` : undefined,
              }}
            >
              {word}
            </div>
          ) : null,
        )}

        {subtitle ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              width: W,
              top: centre + finalHeight / 2 + gap,
              textAlign: "center",
              fontSize: sub.size,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: "-0.025em",
              clipPath: `inset(0 ${(1 - tail) * 50}%)`,
            }}
          >
            {sub.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * A headline that shows its own fitting. The first word fills the frame, and
 * every word after it makes the whole block break and size itself again, so it
 * is always as large as the frame allows. It leaves by outgrowing it.
 */
export const AutoFitTitle: React.FC<AutoFitTitleProps> = ({
  minFontSize = 34,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  speed = 1,
  holdSeconds,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.teal);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, T.words + T.wordsWithin + 0.5],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.5] as const]),
      ]}
    >
      <AutoFitBody
        {...rest}
        {...{ minFontSize, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
