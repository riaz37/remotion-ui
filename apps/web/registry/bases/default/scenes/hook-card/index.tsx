import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  balanceLines,
  fitBlock,
  inkOn,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { markEmphasis } from "@/remotion/lib/text-emphasis";
import {
  drift,
  EASING_CUT_IN,
  EASING_CUT_OUT,
  EASING_SETTLE,
  enterProgress,
} from "@/remotion/lib/timing";

export type HookCardProps = {
  /** The hook line. Newlines are honoured as written. */
  headline: string;
  /** Small line above the hook. */
  kicker?: string;
  /** Supporting line that arrives once the promise has taken the frame. */
  subtitle?: string;
  /**
   * Part of `headline` carrying the promise. A marker hits it, then grows into
   * the whole background. Matched case-insensitively, in whole words.
   */
  emphasis?: string;
  align?: "left" | "center";
  /** The marker, and the background it turns into. */
  accentColor?: string;
  /** Overrides the opening background. */
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /**
   * Second the promise takes over. By default the full line stays up long
   * enough to read, so a longer hook takes over later.
   */
  takeoverAtSeconds?: number;
  /**
   * Seconds to hold before the lines shut again. Left out, the card holds to
   * the last frame, which is what a scene inside a `TransitionSeries` wants.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  open: 0.04,
  openFor: 0.34,
  marker: 0.95,
  markerFor: 0.26,
  windUp: 0.25,
  takeFor: 0.5,
  exitFor: 0.4,
} as const;

/** Line height per kind: display lines lock together, the kicker stands clear. */
const LINE = { kicker: 1.2, plain: 0.9, promise: 0.9 } as const;
/** Characters per line worth trying. The break that sets the type largest wins. */
const PER_LINE = { landscape: [22, 30, 38], portrait: [9, 13, 17] };
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

type Line = { text: string; kind: "kicker" | "plain" | "promise" };

/** Reading speed decides when the full line may go. */
function takeoverTime(headline: string, end: number, override?: number): number {
  if (override !== undefined) return override;
  const words = headline.split(/\s+/).filter(Boolean).length;
  return Math.max(1.3, Math.min(Math.max(1.75, 0.6 + words * 0.23), end - 1.4));
}

function breakLines(
  headline: string,
  emphasis: string | undefined,
  perLine: number,
  width: (text: string) => number,
): Line[] {
  const written = headline.includes("\n");
  return headline.split("\n").flatMap((row) => {
    const groups = markEmphasis(row.trim(), emphasis).reduce<{ text: string; marked: boolean }[]>(
      (all, word) => {
        const last = all[all.length - 1];
        return last && last.marked === word.marked
          ? [...all.slice(0, -1), { ...last, text: `${last.text} ${word.text}` }]
          : [...all, { text: word.text, marked: word.marked }];
      },
      [],
    );
    return groups.flatMap(({ text, marked }) =>
      balanceLines(text, written ? 1 : Math.ceil(text.length / perLine), width).map(
        (line): Line => ({ text: line, kind: marked ? "promise" : "plain" }),
      ),
    );
  });
}

type BodyProps = Pick<HookCardProps, "headline" | "kicker" | "subtitle" | "emphasis" | "holdSeconds"> & {
  align: "left" | "center";
  accent: string;
  page: string;
  fontFamily: string;
  takeAt: number;
  speed: number;
};

const HookBody: React.FC<BodyProps> = ({
  headline,
  kicker,
  subtitle,
  emphasis,
  align,
  accent,
  page,
  fontFamily,
  takeAt,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const full = W * 0.93;
  const em = (text: string, kind: Line["kind"]) =>
    textEm(text, fontFamily, kind === "kicker" ? 600 : 800);

  // Both layouts are made of the same lines, so one can grow into the other.
  const smallest = (candidate: Line[]) => {
    const fitted = candidate.map((line) => full / Math.max(0.01, em(line.text, line.kind)));
    const height = fitted.reduce((sum, size) => sum + size * LINE.plain, 0);
    return Math.min(...fitted) * Math.min(1, (H * 0.94) / Math.max(1, height));
  };
  const body = PER_LINE[portrait ? "portrait" : "landscape"]
    .map((perLine) => breakLines(headline, emphasis, perLine, (text) => em(text, "plain")))
    .reduce((best, next) => (smallest(next) > smallest(best) * 1.05 ? next : best));
  const lines: Line[] = kicker ? [{ text: kicker, kind: "kicker" }, ...body] : body;
  const hasPromise = body.some((line) => line.kind === "promise");
  const kickerSize = kicker
    ? Math.min(H * 0.07, W * 0.065, full / em(kicker, "kicker"))
    : 0;

  // First layout: every line as wide as the frame.
  const wide = lines.map((line) =>
    line.kind === "kicker" ? kickerSize : full / Math.max(0.01, em(line.text, line.kind)),
  );
  const wideHeight = wide.reduce((sum, size, i) => sum + (lines[i].kind === "kicker" ? 0 : size * LINE.plain), 0);
  const shrink = Math.min(1, (H * 0.94 - kickerSize * LINE.kicker) / Math.max(1, wideHeight));
  const first = wide.map((size, i) => (lines[i].kind === "kicker" ? size : size * shrink));

  // Second layout: the promise takes the frame and the rest steps back.
  const sub = fitBlock({
    text: subtitle ?? "",
    maxWidth: W * 0.86,
    maxHeight: H * 0.14,
    maxSize: W * (portrait ? 0.066 : 0.042),
    lineHeight: 1.2,
    width: (text) => textEm(text, fontFamily, 600, -0.025),
  });
  const subGap = subtitle ? H * 0.035 : 0;
  const subHeight = subtitle ? sub.lines.length * sub.size * 1.2 + subGap : 0;
  const isBig = (line: Line) => line.kind === (hasPromise ? "promise" : "plain");
  const bigHeight = lines.reduce((sum, line, i) => sum + (isBig(line) ? wide[i] * LINE.promise : 0), 0);
  const rest = lines.filter((line) => !isBig(line));
  const restLines = rest.reduce((sum, line) => sum + LINE[line.kind], 0);
  // The rest of the sentence keeps a readable size; the promise gives way.
  const bigRoom = H * 0.92 - subHeight - restLines * H * (portrait ? 0.045 : 0.085);
  const bigScale = Math.min(
    1,
    (hasPromise ? Math.min(H * 0.56, bigRoom) : bigRoom) / Math.max(1, bigHeight),
  );
  const promiseSizes = wide.filter((_, i) => isBig(lines[i])).map((size) => size * bigScale);
  const restSize = rest.length
    ? Math.min(
        H * 0.12,
        W * 0.11,
        // Always clearly smaller than the promise.
        ...(hasPromise ? promiseSizes.map((size) => size * 0.72) : []),
        full / Math.max(...rest.map((line) => em(line.text, line.kind))),
        (H * 0.92 - subHeight - bigHeight * bigScale) / restLines,
      )
    : 0;
  const second = lines.map((line, i) =>
    isBig(line)
      ? wide[i] * bigScale
      : line.kind === "kicker"
        ? Math.min(kickerSize, restSize)
        : restSize,
  );

  const leave = (i: number) =>
    holdSeconds === undefined
      ? 0
      : enterProgress(t, holdSeconds + (lines.length - 1 - i) * 0.03, T.exitFor, EASING_CUT_OUT);
  const gap = Math.min(0.22, 0.5 / Math.max(1, lines.length - 1));
  const open = lines.map(
    (_, i) => enterProgress(t, T.open + i * gap, T.openFor, EASING_CUT_IN) * (1 - leave(i)),
  );
  const swept = enterProgress(t, T.marker, T.markerFor, EASING_CUT_IN);
  const take =
    t < takeAt
      ? 0.12 * enterProgress(t, takeAt - T.windUp, T.windUp, EASING_CUT_OUT)
      : mix(0.12, 1, enterProgress(t, takeAt, T.takeFor, EASING_SETTLE));
  const subIn =
    enterProgress(t, takeAt + 0.27, 0.5, EASING_SETTLE) *
    (holdSeconds === undefined ? 1 : 1 - enterProgress(t, holdSeconds, 0.25, EASING_CUT_OUT));

  const sizes = lines.map((_, i) => mix(first[i], second[i], take));
  const heights = sizes.map((size, i) => size * LINE[lines[i].kind] * open[i]);
  const total = heights.reduce((a, b) => a + b, 0);
  const top = (H - total - subHeight * take) / 2;
  const tops = heights.map((_, i) => top + heights.slice(0, i).reduce((a, b) => a + b, 0));

  const promise = lines.map((line, i) => ({ line, i })).filter(({ line }) => line.kind === "promise");
  const firstWidth = Math.max(0, ...promise.map(({ line, i }) => em(line.text, "promise") * sizes[i]));
  const margin = (W - full) / 2;
  const pad = W * 0.012;
  const box = hasPromise
    ? {
        left: mix((align === "left" ? margin : (W - firstWidth) / 2) - pad, 0, take),
        top: mix(tops[promise[0].i], 0, take),
        width: mix(firstWidth + pad * 2, W, take),
        height: mix(promise.reduce((sum, { i }) => sum + heights[i], 0), H, take),
      }
    : null;

  const onAccent = inkOn(accent);
  const hold = drift(frame - ((takeAt + 0.45) * fps) / speed, fps / speed, 0.014);

  /** The same type, coloured for whichever background it is over. */
  const type = (color: string, promiseColor: string) => (
    <AbsoluteFill style={{ color, scale: hold }}>
      {lines.map((line, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: tops[i],
            left: align === "left" ? margin : 0,
            width: align === "left" ? full : W,
            textAlign: align,
            color: line.kind === "promise" ? promiseColor : undefined,
            height: sizes[i] * LINE[line.kind],
            lineHeight: `${sizes[i] * LINE[line.kind]}px`,
            fontSize: sizes[i],
            fontWeight: line.kind === "kicker" ? 600 : 800,
            letterSpacing: `${POSTER_TRACKING}em`,
            whiteSpace: "nowrap",
            transformOrigin: "top",
            transform: `scaleY(${open[i]})`,
          }}
        >
          {line.text}
        </div>
      ))}
      {subtitle ? (
        <div
          style={{
            position: "absolute",
            top: top + total + subGap,
            left: align === "left" ? margin : 0,
            width: align === "left" ? full : W,
            textAlign: align,
            fontSize: sub.size,
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacing: "-0.025em",
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          {sub.lines.map((line) => (
            <div key={line} style={{ transform: `translateY(${(1 - subIn) * sub.lines.length * 110}%)` }}>
              {line}
            </div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill style={{ background: page, fontFamily, overflow: "hidden" }}>
      {type(inkOn(page), inkOn(page))}
      {box ? (
        <div
          style={{
            position: "absolute",
            ...box,
            background: accent,
            overflow: "hidden",
            clipPath: `inset(0 ${(1 - swept) * 100}% 0 0)`,
          }}
        >
          <div style={{ position: "absolute", left: -box.left, top: -box.top, width: W, height: H }}>
            {type(onAccent, readableOn(accent, onAccent === POSTER.ink ? POSTER.paper : POSTER.ink))}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The opening line of a short. Each line pushes the headline open, a marker
 * hits the promise, and the marker grows until it is the background: the
 * promise ends up as large as the frame allows, with the rest of the sentence
 * still around it.
 */
export const HookCard: React.FC<HookCardProps> = ({
  headline,
  kicker,
  subtitle,
  emphasis,
  align = "center",
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme = "light",
  takeoverAtSeconds,
  holdSeconds,
  speed = 1,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const page = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const end = holdSeconds ?? (durationInFrames / fps) * speed;
  const takeAt = takeoverTime(headline, end, takeoverAtSeconds);

  return (
    <PosterFrame
      background={page}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 1.25],
        [takeAt - T.windUp, takeAt + 0.8],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.8] as const]),
      ]}
    >
      <HookBody
        {...{ headline, kicker, subtitle, emphasis, align, page, fontFamily, takeAt, holdSeconds, speed }}
        accent={accentColor}
      />
    </PosterFrame>
  );
};
