import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  mixColor,
  placeWords,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type QuizQuestionProps = {
  question?: string;
  /** Two to six answers in display order. Four is the readable maximum at 1080p. */
  options?: string[];
  /** Index of the right answer. */
  correctIndex?: number;
  /**
   * Index the scene picks before the reveal. Set it to `correctIndex` for a
   * right pick, or -1 for no pick at all.
   */
  pickedIndex?: number;
  /** Small line above the question. */
  eyebrow?: string;
  /** Second the first option arrives. */
  optionsAtSeconds?: number;
  /** Seconds between options. */
  staggerSeconds?: number;
  /** Second the pick lands. */
  pickAtSeconds?: number;
  /** Second the right answer is revealed. */
  revealAtSeconds?: number;
  /**
   * Seconds before the question closes over the answer. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Tile that is picked. */
  accentColor?: string;
  correctColor?: string;
  wrongColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_OPTIONS = [
  "It bundles a runtime you ship",
  "It copies the source into your repo",
  "It renders on our servers",
  "It needs a paid licence",
];

const LETTERS = ["A", "B", "C", "D", "E", "F"];
/** Seconds between the verdict and the right answer taking the frame. */
const VERDICT = 0.38;
const TAKE_FOR = 0.6;
const EXIT_FOR = 0.42;
/** Extra room the picked tile takes from its neighbours. */
const SWELL = 0.35;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Shares of one axis: even, then leaning to the pick, then all to the answer. */
export function trackShares(
  count: number,
  picked: number,
  pick: number,
  correct: number,
  take: number,
): number[] {
  const weights = Array.from({ length: count }, (_, i) => (i === picked ? 1 + SWELL * pick : 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((weight, i) => mix(weight / sum, i === correct ? 1 : 0, take));
}

type BodyProps = Required<
  Pick<
    QuizQuestionProps,
    | "question"
    | "correctIndex"
    | "pickedIndex"
    | "optionsAtSeconds"
    | "staggerSeconds"
    | "pickAtSeconds"
    | "revealAtSeconds"
    | "accentColor"
    | "correctColor"
    | "wrongColor"
    | "fontFamily"
    | "speed"
  >
> &
  Pick<QuizQuestionProps, "eyebrow" | "holdSeconds"> & { answers: string[]; field: string; ground: string };

const QuizBody: React.FC<BodyProps> = ({
  question,
  answers,
  correctIndex,
  pickedIndex,
  eyebrow,
  optionsAtSeconds,
  staggerSeconds,
  pickAtSeconds,
  revealAtSeconds,
  accentColor,
  correctColor,
  wrongColor,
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
  const count = answers.length;
  const cols = portrait || count % 2 === 1 ? 1 : 2;
  const rows = Math.max(1, Math.ceil(count / cols));
  const valid = (index: number) => index >= 0 && index < count;

  const pick = valid(pickedIndex) ? enterProgress(t, pickAtSeconds, 0.34, EASING_SETTLE) : 0;
  const verdict = valid(correctIndex) ? enterProgress(t, revealAtSeconds, 0.26) : 0;
  const take = valid(correctIndex)
    ? enterProgress(t, revealAtSeconds + VERDICT, TAKE_FOR, EASING_SETTLE)
    : 0;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  // The question has the frame to itself, then makes room for the answers.
  const pad = short * 0.06;
  const small = short * 0.047;
  const above = eyebrow ? small * 1.5 : 0;
  const band = H * (portrait ? 0.3 : 0.32);
  const asked = fitBlock({
    text: question,
    maxWidth: W - pad * 2,
    maxHeight: band - above - pad * 1.6,
    maxSize: short * 0.2,
    maxLines: portrait ? 5 : 3,
    lineHeight: 0.98,
    width: display,
  });
  const alone = fitBlock({
    text: question,
    maxWidth: W - pad * 2,
    maxHeight: H * 0.8 - above,
    maxSize: H * 0.4,
    maxLines: portrait ? 8 : 5,
    lineHeight: 0.98,
    width: display,
  });
  const room = count > 0 ? enterProgress(t, optionsAtSeconds - 0.1, 0.55, EASING_SETTLE) : 0;
  const shown = enterProgress(t, 0.02, 0.4, EASING_SETTLE);
  const bandNow = mix(mix(H, band, room), H, leave);
  // Sideways first and upwards second, so no word crosses the line it is joining.
  const across = count > 0 ? enterProgress(t, optionsAtSeconds - 0.1, 0.2, EASING_CUT_IN) : 0;
  const upwards = count > 0 ? enterProgress(t, optionsAtSeconds + 0.03, 0.24, EASING_CUT_IN) : 0;
  const size = mix(alone.size, asked.size, across);
  const askedHeight = Math.min(
    mix(alone.lines.length * alone.size, asked.lines.length * asked.size, upwards) * 0.98,
    bandNow - above - pad,
  );
  // Evens out the shrinking type, or the words would overshoot the right edge.
  const along = (across * asked.size) / size;
  // The words travel from one set of breaks to the other, in em so the spacing holds.
  const large = placeWords({ ...alone, size: 1 }, 0.98, display, "left");
  const set = placeWords({ ...asked, size: 1 }, 0.98, display, "left");

  const col = (index: number) => (valid(index) ? index % cols : -1);
  const row = (index: number) => (valid(index) ? Math.floor(index / cols) : -1);
  const widths = trackShares(cols, col(pickedIndex), pick, col(correctIndex), take).map((share) => share * W);
  const heights = trackShares(rows, row(pickedIndex), pick, row(correctIndex), take).map(
    (share) => share * (H - band),
  );
  const before = (list: number[], index: number) => list.slice(0, index).reduce((a, b) => a + b, 0);

  const evenW = W / cols;
  const evenH = (H - band) / rows;
  // Answers share a size while they compete.
  const gutter = small * 1.9;
  const fitted = answers.map((answer) =>
    fitBlock({
      text: answer,
      maxWidth: (evenW - pad * 1.4 - gutter) * 0.94,
      maxHeight: evenH * 0.72,
      maxSize: short * 0.12,
      maxLines: 3,
      lineHeight: 1,
      width: display,
    }),
  );
  const common = Math.min(...fitted.map((item) => item.size));

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, whiteSpace: "nowrap", overflow: "hidden" }}>
      {answers.map((answer, i) => {
        const arrive = enterProgress(t, optionsAtSeconds + i * staggerSeconds, 0.45, EASING_SETTLE);
        if (arrive <= 0) return null;
        const right = i === correctIndex;
        const chosen = i === pickedIndex;
        const base = mixColor(ink, ground, 0.09 * i);
        const picked = chosen ? mixColor(base, accentColor, pick) : base;
        const tone = right
          ? mixColor(picked, correctColor, verdict)
          : chosen
            ? mixColor(picked, wrongColor, verdict)
            : picked;
        const width = widths[i % cols];
        const height = heights[Math.floor(i / cols)];
        const { lines } = fitted[i];
        const widest = Math.max(0.01, ...lines.map(display));
        const full = Math.min(
          (W - pad * 1.4 - gutter) * 0.94 / widest,
          ((H - band) * 0.7) / lines.length,
          short * 0.3,
        );
        const squeeze = Math.min(1, width / evenW, height / evenH);
        const lean = chosen ? 1 + 0.1 * pick * (1 - take) : 1;
        const type = mix(common * lean * squeeze, right ? full : common * squeeze, take);
        const marked = right || chosen ? verdict : 0;
        const mark = mix(small * 1.3, short * 0.16, right ? take : 0) * (right ? 1 : squeeze);
        const color = inkOn(tone);

        return (
          <div
            key={`${answer}-${i}`}
            style={{
              position: "absolute",
              left: before(widths, i % cols),
              top: band + before(heights, Math.floor(i / cols)) + (1 - arrive) * H,
              // A pixel over, so no seam shows between tiles.
              width: width + 1,
              height: height + 1,
              overflow: "hidden",
              background: tone,
              color,
              display: "flex",
              alignItems: "center",
              boxSizing: "border-box",
              paddingLeft: pad * 0.7,
            }}
          >
            <div
              style={{
                width: gutter,
                flexShrink: 0,
                fontSize: small * squeeze,
                fontWeight: 600,
                lineHeight: 1,
              }}
            >
              {LETTERS[i]}
            </div>
            <div
              style={{
                fontSize: type,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
                transformOrigin: "left center",
                scale: right
                  ? drift(frame - ((revealAtSeconds + VERDICT) * fps) / speed, fps / speed, 0.008)
                  : undefined,
              }}
            >
              {lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
            {marked > 0 ? (
              <svg
                width={mark}
                height={mark}
                viewBox="0 0 24 24"
                fill="none"
                style={{ position: "absolute", right: pad * 0.5, bottom: pad * 0.4 }}
              >
                <path
                  d={right ? "M3 13l6 6L21.5 5.5" : "M5 5l14 14M19 5L5 19"}
                  stroke={color}
                  strokeWidth={4}
                  pathLength={1}
                  strokeDasharray="1 2"
                  strokeDashoffset={1 - marked}
                />
              </svg>
            ) : null}
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          inset: 0,
          height: bandNow,
          background: field,
          boxSizing: "border-box",
          padding: `0 ${pad}px`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            // Only while it opens and closes: the words travel outside this box in between.
            clipPath: shown < 1 || leave > 0 ? `inset(${leave * 100}% -5% ${(1 - shown) * 120 - 20}%)` : undefined,
          }}
        >
          {eyebrow ? (
            <div
              style={{ height: above, fontSize: small, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.025em" }}
            >
              {eyebrow}
            </div>
          ) : null}
          <div
            style={{
              position: "relative",
              height: askedHeight,
              fontSize: size,
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: `${POSTER_TRACKING}em`,
            }}
          >
            {asked.lines.join(" ").split(" ").map((word, i) => (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: mix(large[i]?.x ?? 0, set[i]?.x ?? 0, along) * size,
                  top: askedHeight / 2 + mix(large[i]?.y ?? 0, set[i]?.y ?? 0, upwards) * size,
                }}
              >
                {word}
              </span>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The answers tile the frame and compete for it. A pick swells at its
 * neighbours' expense; the reveal marks it right or wrong, and then the right
 * answer pushes every other one out until it has all the room.
 */
export const QuizQuestion: React.FC<QuizQuestionProps> = ({
  question = "What does the RemotionUI CLI actually do?",
  options = DEFAULT_OPTIONS,
  correctIndex = 1,
  pickedIndex = 2,
  eyebrow = "Question 3 of 8",
  optionsAtSeconds = 0.75,
  staggerSeconds = 0.12,
  pickAtSeconds = 1.85,
  revealAtSeconds = 2.45,
  holdSeconds,
  accentColor = POSTER.gold,
  correctColor = POSTER.teal,
  wrongColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme = "light",
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const answers = options.slice(0, 6);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, optionsAtSeconds + answers.length * staggerSeconds + 0.45],
        [pickAtSeconds, pickAtSeconds + 0.34],
        [revealAtSeconds + VERDICT, revealAtSeconds + VERDICT + TAKE_FOR],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + EXIT_FOR] as const]),
      ]}
    >
      <QuizBody
        {...{ question, answers, correctIndex, pickedIndex, eyebrow, optionsAtSeconds, staggerSeconds }}
        {...{ pickAtSeconds, revealAtSeconds, accentColor, correctColor, wrongColor }}
        {...{ field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
