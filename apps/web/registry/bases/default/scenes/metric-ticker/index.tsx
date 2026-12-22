import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { buildLinePath, countTo, formatCompactNumber, getChartDomain, scaleValue } from "@/remotion/lib/chart-utils";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type MetricTickerItem = {
  label: string;
  value: number;
  /**
   * Value the counter starts from. Defaults to 0. Set it above `value` for a
   * metric that improves by falling — a latency figure that ticks *up* to its
   * final number while claiming a saving reads backwards.
   */
  from?: number;
  /** Unit appended to the counted value, e.g. `"min"`. */
  suffix?: string;
  /** Symbol placed before the value, e.g. `"$"`. */
  prefix?: string;
  /** Signed change, e.g. `"+18%"` — the sign picks the arrow. */
  delta?: string;
  /**
   * Recent history, drawn as a skyline under the value. Without it
   * the skyline runs straight from `from` to `value`.
   */
  trend?: number[];
  /** Overrides the skyline colour for this metric. */
  color?: string;
};

export type MetricTickerProps = {
  metrics: MetricTickerItem[];
  title?: string;
  /** Short line opposite the title: the period, the source. */
  eyebrow?: string;
  /** Formats the counted value. */
  valueFormatter?: (value: number) => string;
  /** Metrics beyond this count are dropped rather than squeezed. */
  maxCards?: number;
  backgroundColor?: string;
  /** The skyline. Defaults to the text colour. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /**
   * Seconds before the skyline rises and floods the frame. Omit to hold, which
   * is right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Ink or paper background. Without it the panel is red. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  title: 0,
  /** The skyline sets off here when there is a header, and at once without one. */
  run: 0.22,
  /** Each metric sets off this long after the one before it. */
  stagger: 0.3,
  runFor: 0.85,
  exitFor: 0.42,
} as const;

const ARROW = { "+": "\u2191", "-": "\u2193", "\u2212": "\u2193" } as Record<string, string>;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** The value on screen at `progress`, stepped in the precision it lands on. */
function valueAt(metric: MetricTickerItem, progress: number): number {
  const from = metric.from ?? 0;
  return progress >= 1 ? metric.value : from + countTo(metric.value - from, progress);
}

/** Skyline of a metric in a unit box, low point first at 0.28 of the height. */
function skyline(metric: MetricTickerItem): { x: number; y: number }[] {
  const history =
    metric.trend && metric.trend.length > 1 ? metric.trend : [metric.from ?? 0, metric.value];
  const domain = getChartDomain(history);
  return history.map((value, i) => ({
    x: i / (history.length - 1),
    y: 1 - mix(0.28, 1, scaleValue(value, domain.min, domain.max)),
  }));
}

type BodyProps = Required<Pick<MetricTickerProps, "metrics" | "valueFormatter" | "fontFamily" | "speed">> &
  Pick<MetricTickerProps, "title" | "eyebrow" | "holdSeconds"> & {
    accent: string;
    field: string;
    ground: string;
  };

const TickerBody: React.FC<BodyProps> = ({
  metrics,
  title,
  eyebrow,
  valueFormatter,
  accent,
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
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);
  const count = metrics.length;

  const pad = W * (portrait ? 0.06 : 0.025);
  const small = short * 0.048;
  const heading = fitBlock({
    text: title ?? "",
    maxWidth: portrait || !eyebrow ? W - pad * 2 : W * 0.94 - pad * 2 - label(eyebrow) * small,
    maxHeight: H * (portrait ? 0.14 : 0.16),
    maxSize: short * (portrait ? 0.14 : 0.15),
    lineHeight: 0.98,
    width: (text) => textEm(text, fontFamily),
  });
  const headTop = H * (portrait ? 0.045 : 0.045);
  const hasHeader = Boolean(title || eyebrow);
  const above = portrait && eyebrow ? small * 1.5 : 0;
  const head = hasHeader
    ? headTop + above + (title ? heading.lines.length * heading.size * 0.98 : small * 1.2) + H * (portrait ? 0.03 : 0.06)
    : H * (portrait ? 0.03 : 0.06);

  const cell = portrait ? { w: W, h: (H - head) / count } : { w: W / count, h: H - head };
  const textOf = (metric: MetricTickerItem, value: number) =>
    `${metric.prefix ?? ""}${valueFormatter(value)}${metric.suffix ?? ""}`;
  // One size for every number, set by the widest it gets on the way up.
  const widest = Math.max(
    ...metrics.flatMap((metric) =>
      Array.from({ length: 13 }, (_, step) =>
        textEm(textOf(metric, valueAt(metric, step / 12)).replace(/\d/g, "0"), fontFamily, 800, -0.05),
      ),
    ),
  );
  const number = Math.min(
    (cell.w - pad * 2) / widest,
    cell.h * (portrait ? 0.36 : 0.4),
    short * 0.36,
  );
  const inner = cell.w - pad * 2;
  const deltaText = (metric: MetricTickerItem) => {
    const delta = metric.delta?.trim() ?? "";
    return ARROW[delta.charAt(0)] ? `${ARROW[delta.charAt(0)]}${delta.slice(1)}` : delta;
  };
  const caption = Math.min(
    short * 0.052,
    ...metrics.map((metric) =>
      inner / Math.max(1, Math.max(label(metric.label), 0) + (metric.delta ? label(deltaText(metric)) + 0.7 : 0)),
    ),
  );
  // Too long to share a line: the change drops under the label instead.
  const stacked = caption < short * 0.042;
  const line = stacked
    ? Math.min(short * 0.052, ...metrics.map((metric) => inner / Math.max(1, label(metric.label))))
    : caption;
  const textHeight = number * 0.95 + line * 1.3 * (stacked && metrics.some((m) => m.delta) ? 2 : 1);
  // The peaks stop short of the numbers, so ink never runs into ink.
  const land = Math.max(cell.h * 0.2, cell.h - textHeight - H * (portrait ? 0.02 : 0.05));

  const shown = (at: number) => enterProgress(t, at, 0.5, EASING_SETTLE);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: drift(frame - (1.6 * fps) / speed, fps / speed, 0.005),
          transformOrigin: "center bottom",
        }}
      >
        {hasHeader ? (
          <div
            style={{
              position: "absolute",
              left: pad,
              right: pad,
              top: headTop,
              display: "flex",
              flexDirection: portrait ? "column-reverse" : "row",
              justifyContent: "space-between",
              whiteSpace: "nowrap",
            }}
          >
            <div>
              {heading.lines.map((row, i) => (
                <div
                  key={row}
                  style={{
                    fontSize: heading.size,
                    fontWeight: 800,
                    lineHeight: 0.98,
                    letterSpacing: `${POSTER_TRACKING}em`,
                    clipPath: `inset(-10% ${(1 - shown(T.title + i * 0.08)) * 100}% -20% -2%)`,
                  }}
                >
                  {row}
                </div>
              ))}
            </div>
            {eyebrow ? (
              <div
                style={{
                  height: portrait ? above : undefined,
                  fontSize: small,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  letterSpacing: "-0.025em",
                  opacity: shown(T.title + 0.2),
                }}
              >
                {eyebrow}
              </div>
            ) : null}
          </div>
        ) : null}

        {metrics.map((metric, i) => {
          const start = (hasHeader ? T.run : 0) + i * T.stagger;
          const run = enterProgress(t, start, T.runFor, EASING_SETTLE);
          const up = enterProgress(t, start, 0.4, EASING_SETTLE);
          const tone = metric.color ?? mixColor(accent, ground, 0.1 * (i % 2));
          const points = skyline(metric).map((point) => ({ x: point.x * cell.w, y: point.y * land }));
          return (
            <div
              key={`${metric.label}-${i}`}
              style={{
                position: "absolute",
                left: portrait ? 0 : i * cell.w,
                top: head + (portrait ? i * cell.h : 0),
                width: cell.w,
                height: cell.h,
              }}
            >
              <svg
                width={cell.w + 1}
                height={land + 1}
                viewBox={`0 0 ${cell.w} ${land}`}
                preserveAspectRatio="none"
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: -1,
                  // Grows out of the ground while the front edge runs on.
                  clipPath: `inset(0 ${(1 - run) * 100}% 0 0)`,
                  transformOrigin: "bottom",
                  transform: `scaleY(${mix(0.35, 1, run)})`,
                }}
              >
                <path d={`${buildLinePath(points)} L ${cell.w} ${land} L 0 ${land} Z`} fill={tone} />
              </svg>
              <div
                style={{
                  position: "absolute",
                  left: pad,
                  top: portrait ? cell.h * 0.04 : 0,
                  width: inner,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                <div style={{ transform: `translateY(${(1 - up) * 105}%)` }}>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: stacked ? "column" : "row",
                      justifyContent: "space-between",
                      fontSize: line,
                      fontWeight: 600,
                      lineHeight: 1.3,
                      letterSpacing: "-0.025em",
                    }}
                  >
                    <span>{metric.label}</span>
                    {metric.delta ? (
                      <span style={{ opacity: enterProgress(t, start + T.runFor * 0.6, 0.3) }}>
                        {deltaText(metric)}
                      </span>
                    ) : null}
                  </div>
                  <div
                    style={{
                      fontSize: number,
                      fontWeight: 800,
                      lineHeight: 0.95,
                      letterSpacing: "-0.05em",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {textOf(metric, valueAt(metric, run))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>

      {/* The way out: the ground comes up and swallows everything. */}
      {holdSeconds === undefined
        ? null
        : metrics.map((metric, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (i * W) / count,
                bottom: 0,
                width: W / count + 1,
                height: leaveProgress(t, holdSeconds, i * 0.05, T.exitFor) * H * 1.01,
                background: accent,
              }}
            />
          ))}
    </AbsoluteFill>
  );
};

/**
 * Numbers with the ground moving under them. A skyline of recent history runs
 * across the whole frame, metric by metric, and each number counts up while
 * its own stretch is being drawn. Portrait gives every metric a full-width row.
 */
export const MetricTicker: React.FC<MetricTickerProps> = ({
  metrics,
  valueFormatter = formatCompactNumber,
  maxCards = 4,
  backgroundColor,
  accentColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.red);
  const ground = groundOf(field, theme);
  const items = metrics.slice(0, maxCards);
  if (items.length === 0) return <AbsoluteFill style={{ background: field }} />;

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, T.run + (items.length - 1) * T.stagger + T.runFor],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.7] as const]),
      ]}
    >
      <TickerBody
        {...rest}
        {...{ valueFormatter, field, ground, fontFamily, holdSeconds, speed }}
        metrics={items}
        accent={accentColor ?? inkOn(ground)}
      />
    </PosterFrame>
  );
};
