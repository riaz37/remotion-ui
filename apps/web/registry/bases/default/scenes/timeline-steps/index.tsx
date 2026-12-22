import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type TimelineStep = {
  title: string;
  description?: string;
};

export type TimelineStepsProps = {
  /** Two to five steps, in order. */
  steps: TimelineStep[];
  /** Heading above the wheel. */
  title?: string;
  /** Small line opposite the heading. */
  eyebrow?: string;
  backgroundColor?: string;
  /** The wheel. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the scene sits on teal. */
  theme?: "dark" | "light";
  /**
   * Seconds before the wheel turns everything out of the frame. Omit to hold,
   * which is right inside a `TransitionSeries`, where the transition covers
   * the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  start: 0.5,
  /** Time a step stays level. */
  dwell: 0.72,
  /** Time the wheel takes to turn one notch. */
  travel: 0.48,
  fanFor: 0.7,
  exitFor: 0.5,
} as const;

const NOTCH = Easing.bezier(0.7, 0, 0.2, 1);
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** Second the wheel starts turning to step `index`. */
const turnsAt = (index: number) => T.start + index * (T.dwell + T.travel) - T.travel;
const fansAt = (count: number) => T.start + (count - 1) * (T.dwell + T.travel) + T.dwell;

/** The step that is level at second `t`, as a fraction while the wheel turns. */
export function wheelPosition(t: number, count: number): number {
  return Array.from({ length: Math.max(0, count - 1) }, (_, i) =>
    enterProgress(t, turnsAt(i + 1), T.travel, NOTCH),
  ).reduce((a, b) => a + b, 0);
}

type BodyProps = Required<Pick<TimelineStepsProps, "accentColor" | "fontFamily" | "speed">> &
  Pick<TimelineStepsProps, "title" | "eyebrow" | "holdSeconds"> & {
    list: TimelineStep[];
    field: string;
    ground: string;
  };

const WheelBody: React.FC<BodyProps> = ({
  list,
  title,
  eyebrow,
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
  const count = list.length;
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const pad = short * 0.055;
  const small = short * 0.048;
  const aside = eyebrow && !portrait ? label(eyebrow) * small + pad : 0;
  const above = eyebrow && portrait ? small * 1.5 : 0;
  const headed = fitBlock({
    text: title ?? "",
    maxWidth: W - pad * 2 - aside,
    maxHeight: H * 0.13,
    maxSize: short * 0.16,
    lineHeight: 1,
    width: display,
  });
  const head =
    title || eyebrow ? (title ? headed.lines.length * headed.size : small) + above + pad * 1.5 : 0;

  // The wheel: its middle is out of frame, its rim carries the steps.
  const stage = H - head;
  const rim = W * (portrait ? 0.3 : 0.29);
  const radius = portrait ? W * 1.25 : H * 0.95;
  const centre = { x: rim - radius, y: head + stage / 2 };
  const gap = short * 0.045;
  const reach = radius + gap;
  const textRoom = W - rim - gap - pad;
  const spacing = (stage * (portrait ? 0.72 : 0.84)) / Math.max(1, count);
  const notch = portrait ? 30 : 27;
  const fanned = (Math.asin(Math.min(0.9, spacing / reach)) * 180) / Math.PI;

  const type = list.map((step) => {
    const name = fitBlock({
      text: step.title,
      maxWidth: textRoom,
      maxHeight: spacing * (step.description ? 0.46 : 0.8),
      maxSize: short * 0.17,
      lineHeight: 1,
      width: display,
    });
    const note = fitBlock({
      text: step.description ?? "",
      maxWidth: textRoom,
      maxHeight: spacing * (portrait ? 0.36 : 0.26),
      maxSize: short * 0.062,
      maxLines: 3,
      lineHeight: 1.15,
      width: label,
    });
    const largeNote = fitBlock({
      text: step.description ?? "",
      maxWidth: textRoom,
      maxHeight: stage * 0.2,
      maxSize: short * 0.062,
      maxLines: 4,
      lineHeight: 1.15,
      width: label,
    });
    const level = fitBlock({
      text: step.title,
      maxWidth: textRoom,
      maxHeight: stage * 0.46,
      maxSize: short * 0.3,
      maxLines: portrait ? 4 : 3,
      lineHeight: 1,
      width: display,
    });
    return { name, note, level, largeNote };
  });
  const common = Math.min(...type.map((item) => item.name.size));
  // Too many steps, or too much copy: the closing view keeps the names only.
  const noted = type.every(({ note }) => note.lines.length === 0 || note.size >= short * 0.036);

  const arrive = enterProgress(t, 0.05, 0.75, EASING_SETTLE);
  const position = wheelPosition(t, count) - (1 - arrive) * 2.2;
  const fan = count > 1 ? enterProgress(t, fansAt(count), T.fanFor, NOTCH) : 0;
  const leave = leaveProgress(t, holdSeconds, 0, T.exitFor);
  // Never quite still: the wheel keeps creeping the way it has been turning.
  const creep = (Math.max(0, t - T.start) % 1e6) * 0.12;
  const shown = enterProgress(t, 0.02, 0.45, EASING_SETTLE) * (1 - leave);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, whiteSpace: "nowrap", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: centre.x - radius - (1 - arrive + leave) * rim * 1.1,
          top: centre.y - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: "50%",
          background: accentColor,
        }}
      />
      {list.map((step, i) => {
        const turning = (i - position) * notch;
        const resting = (i - (count - 1) / 2) * fanned;
        const angle = mix(turning, resting, fan) - creep - leave * 75;
        if (Math.abs(angle) > 80) return null;
        const near = Math.max(0, 1 - Math.abs(i - position));
        const { name, note, level, largeNote } = type[i];
        // Two settings of the same step: one for its turn, one for the closing
        // view. They swap at the moment both are the same size.
        const large = fan < 0.5;
        const set = large ? level : { lines: name.lines, size: common };
        const extra = large ? largeNote : note;
        const scale = large
          ? mix(common / level.size, 1, near * (1 - fan * 2)) * (1 - Math.sin(Math.PI * fan) * 0.25)
          : 1 - Math.sin(Math.PI * fan) * 0.25;
        const numeral = mix(common, Math.min(stage * 0.34, rim * 0.95), large ? near * (1 - fan * 2) : 0);
        return (
          <div
            key={`${step.title}-${i}`}
            style={{
              position: "absolute",
              left: centre.x,
              top: centre.y,
              width: 0,
              height: 0,
              rotate: `${angle}deg`,
            }}
          >
            <div
              style={{
                position: "absolute",
                right: -(radius - gap * 0.8),
                translate: "0 -50%",
                rotate: `${-angle * fan}deg`,
                color: inkOn(accentColor),
                fontSize: numeral,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                position: "absolute",
                left: reach,
                transformOrigin: "left center",
                // Upright by the closing view, so it reads as a list.
                transform: `translateY(-50%) rotate(${-angle * fan}deg) scale(${scale})`,
              }}
            >
              <div
                style={{
                  fontSize: set.size,
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: `${POSTER_TRACKING}em`,
                }}
              >
                {set.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              {extra.lines.length > 0 && (large || noted) ? (
                <div
                  style={{
                    marginTop: extra.size * (large ? 0.4 : 0.1),
                    fontSize: extra.size,
                    fontWeight: 600,
                    lineHeight: 1.15,
                    letterSpacing: "-0.025em",
                    opacity: large ? enterProgress(near, 0.6, 0.4) * (1 - fan * 2) : fan * 2 - 1,
                  }}
                >
                  {extra.lines.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}

      {head > 0 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            height: head,
            boxSizing: "border-box",
            padding: `${pad * 0.75}px ${pad}px`,
            background: field,
          }}
        >
          <div style={{ position: "relative", minHeight: small * 1.2, clipPath: `inset(${(1 - shown) * 100}% -5% -20%)` }}>
            {eyebrow ? (
              <div
                style={{
                  ...(portrait ? { height: above } : { position: "absolute", right: 0, top: 0 }),
                  fontSize: small,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  letterSpacing: "-0.025em",
                }}
              >
                {eyebrow}
              </div>
            ) : null}
            {title ? (
              <div
                style={{
                  fontSize: headed.size,
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: `${POSTER_TRACKING}em`,
                }}
              >
                {headed.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The steps ride the rim of a wheel bigger than the frame. It turns one notch
 * at a time, so each step comes up level and large while the last one rolls
 * away, and at the end it fans them all out to be read together.
 */
export const TimelineSteps: React.FC<TimelineStepsProps> = ({
  steps,
  backgroundColor,
  accentColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.teal);
  const list = steps.slice(0, 5);
  const wheel = accentColor ?? (theme === "dark" ? POSTER.gold : theme === "light" ? POSTER.red : POSTER.ink);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 0.8],
        ...list.slice(1).map((_, i) => [turnsAt(i + 1), turnsAt(i + 1) + T.travel] as const),
        [fansAt(list.length), fansAt(list.length) + T.fanFor],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + T.exitFor] as const]),
      ]}
    >
      <WheelBody
        {...rest}
        {...{ list, field, fontFamily, holdSeconds, speed }}
        accentColor={wheel}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
