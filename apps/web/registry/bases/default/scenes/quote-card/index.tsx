import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  balanceLines,
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { markEmphasis } from "@/remotion/lib/text-emphasis";
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type QuoteCardProps = {
  quote: string;
  /**
   * Phrase inside the quote that takes the accent colour, word by word. Matched
   * case-insensitively over the whole quote, so it may span a line break.
   */
  emphasis?: string;
  author?: string;
  /** Second attribution line: role, company, handle. */
  role?: string;
  /** Initials in a disc beside the attribution. Omit to leave the disc out. */
  initials?: string;
  /** Characters per line. Omit to break the quote where it can be set largest. */
  charsPerLine?: number;
  backgroundColor?: string;
  /** The quote marks and the emphasised phrase. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /**
   * Seconds before the marks close on the quote again. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  land: 0,
  landFor: 0.26,
  part: 0.5,
  partFor: 0.8,
  emphasis: 1.3,
  perWord: 0.1,
  author: 1.15,
  exitFor: 0.5,
} as const;

const LINE = 1;
const MARK =
  "M24 4C12 10 4 21 4 34c0 8 5 14 12 14s12-5 12-12-5-12-11-12c-1 0-2 0-3 .3C16 18 20 11 27 7l-3-3ZM58 4C46 10 38 21 38 34c0 8 5 14 12 14s12-5 12-12-5-12-11-12c-1 0-2 0-3 .3C50 18 54 11 61 7l-3-3Z";
/** Width over height of the mark's own box. */
const MARK_RATIO = 58 / 44;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

type BodyProps = Required<Pick<QuoteCardProps, "quote" | "accentColor" | "fontFamily" | "speed">> &
  Pick<QuoteCardProps, "emphasis" | "author" | "role" | "initials" | "charsPerLine" | "holdSeconds"> & {
    field: string;
    ground: string;
  };

const QuoteBody: React.FC<BodyProps> = ({
  quote,
  emphasis,
  author,
  role,
  initials,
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
  const short = Math.min(W, H);
  const ink = inkOn(ground);
  const display = (text: string) => textEm(text, fontFamily);

  const padX = W * (portrait ? 0.06 : 0.045);
  const padY = H * (portrait ? 0.05 : 0.065);
  const mark = short * (portrait ? 0.17 : 0.135);
  const gap = H * (portrait ? 0.03 : 0.028);
  const top = padY + mark + gap;
  const room = H - top * 2;
  const fitted = fitBlock({
    text: quote,
    maxWidth: W - padX * 2,
    maxHeight: room,
    maxSize: H * 0.3,
    maxLines: portrait ? 10 : 6,
    lineHeight: LINE,
    width: display,
  });
  const asked = charsPerLine
    ? balanceLines(quote, Math.ceil(quote.length / charsPerLine), display)
    : undefined;
  const lines = asked ?? fitted.lines;
  const size = asked
    ? Math.min((W - padX * 2) / Math.max(0.01, ...asked.map(display)), room / (asked.length * LINE))
    : fitted.size;

  const words = markEmphasis(lines.join(" "), emphasis);
  const rows = lines.map((line, i) => {
    const before = lines.slice(0, i).reduce((sum, row) => sum + row.split(" ").length, 0);
    return words.slice(before, before + line.split(" ").length);
  });

  const closing = leaveProgress(t, holdSeconds, 0.05, 0.36);
  const parted = enterProgress(t, T.part, T.partFor, EASING_SETTLE) * (1 - closing);
  const landed = enterProgress(t, T.land, T.landFor, EASING_CUT_IN);
  const gone = leaveProgress(t, holdSeconds, 0.36, 0.2);
  const authorIn =
    enterProgress(t, T.author, 0.5, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.22));

  // Both marks start as one large pair in the middle, then run to their corners.
  const bigMark = short * 0.4;
  const height = mix(bigMark, mark, parted);
  const width = height * MARK_RATIO;
  const apart = width / 2 + height * 0.14;
  const opening = {
    x: mix(W / 2 - apart, padX + width / 2, parted),
    y: mix(H / 2, padY + height / 2, parted),
  };
  const glyph = (x: number, y: number, flipped: boolean) => (
    <svg
      width={width}
      height={height}
      viewBox="4 4 58 44"
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        // They slam together from the sides and go out the same way they met.
        transform: `translateX(${(flipped ? 1 : -1) * (1 - landed) * W * 0.7}px) scale(${1 - gone}) rotate(${flipped ? 180 : 0}deg)`,
      }}
    >
      <path d={MARK} fill={accentColor} />
    </svg>
  );

  const beside = W - padX * 2 - mark * MARK_RATIO * 1.25 - (initials ? mark * 0.86 + short * 0.03 : 0);
  const nameSize = Math.min(short * 0.062, beside / Math.max(1, display(author ?? "")));
  const about = fitBlock({
    text: role ?? "",
    maxWidth: beside,
    maxHeight: mark - nameSize * 1.1,
    maxSize: short * 0.047,
    lineHeight: 1.15,
    width: (text) => textEm(text, fontFamily, 600, -0.02),
  });
  const hot = readableOn(ground, accentColor);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: drift(frame - ((T.part + 0.5) * fps) / speed, fps / speed, 0.007) }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: W,
            height: H,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            paddingLeft: padX,
            boxSizing: "border-box",
            fontSize: size,
            fontWeight: 800,
            lineHeight: LINE,
            letterSpacing: `${POSTER_TRACKING}em`,
            whiteSpace: "nowrap",
            // Nothing shows outside the two marks.
            clipPath: `inset(${mix(50, 0, parted)}% ${mix(50, 0, parted)}%)`,
          }}
        >
          {rows.map((row, i) => (
            <div key={i}>
              {row.map((word, n) => {
                const lit = word.marked
                  ? enterProgress(t, T.emphasis + word.order * T.perWord, 0.3, EASING_CUT_IN)
                  : 0;
                return (
                  <span key={n}>
                    <span style={{ position: "relative", display: "inline-block" }}>
                      {/* Two halves of one word, so nothing is painted over its neighbours. */}
                      <span style={{ display: "inline-block", clipPath: lit > 0 ? `inset(-30% -10% -30% ${lit * 100}%)` : undefined }}>
                        {word.text}
                      </span>
                      {lit > 0 ? (
                        <span
                          style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            color: hot,
                            clipPath: `inset(-30% ${lit < 1 ? (1 - lit) * 100 : -10}% -30% -10%)`,
                          }}
                        >
                          {word.text}
                        </span>
                      ) : null}
                    </span>
                    {n < row.length - 1 ? " " : null}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {author ? (
          <div
            style={{
              position: "absolute",
              left: padX,
              bottom: padY,
              height: mark,
              display: "flex",
              alignItems: "center",
              gap: short * 0.03,
              whiteSpace: "nowrap",
              clipPath: `inset(0 ${(1 - authorIn) * 100}% 0 0)`,
            }}
          >
            {initials ? (
              <div
                style={{
                  width: mark * 0.86,
                  height: mark * 0.86,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: ink,
                  color: ground,
                  fontSize: mark * 0.36,
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                }}
              >
                {initials}
              </div>
            ) : null}
            <div>
              <div style={{ fontSize: nameSize, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.035em" }}>
                {author}
              </div>
              {role ? (
                <div style={{ fontSize: about.size, fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
                  {about.lines.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {glyph(opening.x, opening.y, false)}
        {glyph(W - opening.x, H - opening.y, true)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Two quote marks do all the work. They slam together in the middle of the
 * frame, push apart to opposite corners, and the quote is what was between
 * them. On the way out they close on it.
 */
export const QuoteCard: React.FC<QuoteCardProps> = ({
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme = "light",
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 1.5],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.7] as const]),
      ]}
    >
      <QuoteBody
        {...rest}
        {...{ accentColor, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
