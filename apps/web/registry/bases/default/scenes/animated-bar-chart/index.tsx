import type { CSSProperties } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  countTo,
  formatAxisValue,
  formatCompactNumber,
  niceDomain,
  type ChartDatum,
} from "@/remotion/lib/chart-utils";
import {
  fitBlock,
  inkOn,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type AnimatedBarChartProps = {
  data: ChartDatum[];
  title?: string;
  /** Supporting line under the title: the read, not a repeat of the title. */
  subtitle?: string;
  /** Fixed top of the scale. Without it the leader breaks the scale. */
  maxValue?: number;
  /** Formats the value on each bar. */
  valueFormatter?: (value: number) => string;
  /** Label of the bar that carries `accentColor`. Defaults to the largest. */
  highlightLabel?: string;
  /** Orders the bars by value. Turn it off for days, months or steps. */
  sort?: boolean;
  /** Gridlines with values. Off by default: every bar carries its own number. */
  showAxis?: boolean;
  /** Bars beyond this count are dropped rather than squeezed. */
  maxBars?: number;
  /** Bars without the highlight. Defaults to steps of the background colour. */
  barColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /**
   * Seconds the finished chart holds before the bars drop out of the frame.
   * Omit to leave it up, which is right inside a `TransitionSeries`.
   */
  holdSeconds?: number;
  /** Ink or paper background. Without it the chart sits on teal. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  bars: 0.12,
  stagger: 0.09,
  growFor: 0.8,
  /** The leader waits low, then goes through the top of the scale. */
  breakAt: 1.3,
  breakFor: 0.75,
  title: 1.62,
  delta: 1.9,
  exitFor: 0.42,
} as const;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

type BodyProps = Required<
  Pick<AnimatedBarChartProps, "data" | "valueFormatter" | "sort" | "showAxis" | "fontFamily" | "speed">
> &
  Pick<
    AnimatedBarChartProps,
    "title" | "subtitle" | "maxValue" | "highlightLabel" | "barColor" | "accentColor" | "holdSeconds"
  > & { field: string };

const ChartBody: React.FC<BodyProps> = ({
  data,
  title,
  subtitle,
  maxValue,
  valueFormatter,
  highlightLabel,
  sort,
  showAxis,
  barColor,
  accentColor,
  field,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const ink = inkOn(field);

  const count = data.length;
  const values = data.map((item) => Math.max(0, item.value));
  const largest = Math.max(...values);
  const lead = values.lastIndexOf(largest);
  const runnerUp = Math.max(0, ...values.filter((_, i) => i !== lead));
  const picked = data.findIndex((item) => item.label === highlightLabel);
  const hot = picked < 0 ? lead : picked;

  // Ranked columns free the top left corner for the title. Anything else
  // needs a strip of its own.
  const strip = Boolean(title) && (portrait || !sort || count === 1);
  const head = strip ? H * (portrait ? 0.25 : 0.27) : 0;
  const gutter = showAxis ? (portrait ? H * 0.045 : W * 0.075) : 0;
  const cell = (portrait ? H - head - gutter : W - gutter) / count;
  const span = portrait ? W : H - head;

  const leave = (i: number) =>
    holdSeconds === undefined
      ? 0
      : enterProgress(t, holdSeconds + (i === lead ? count : i) * 0.03, T.exitFor, EASING_CUT_OUT);
  const progress = data.map((_, i) => {
    const rise = enterProgress(t, T.bars + i * T.stagger, T.growFor, EASING_SETTLE);
    return i === lead && count > 1
      ? mix(0.3 * rise, 1, enterProgress(t, T.breakAt, T.breakFor, EASING_SETTLE))
      : rise;
  });
  const now = values.map((value, i) => value * progress[i]);

  // The leader stops where the runner-up still clears the title.
  const crown =
    title && !strip ? Math.min(0.93, (0.7 * largest) / Math.max(1e-9, runnerUp)) : strip && !portrait ? 1 : 0.93;
  const scale =
    maxValue !== undefined
      ? Math.max(maxValue, 1e-9) / crown
      : Math.max(count > 1 ? runnerUp / 0.84 : 0, now[lead] / crown, largest * 0.02, 1e-9);
  const settled = maxValue !== undefined ? scale : Math.max(runnerUp / 0.84, largest / crown, 1e-9);
  const length = (value: number, domain: number) => Math.min(1, value / domain) * span;

  const digits = (text: string) => text.replace(/\d/g, "0");
  const widest = Math.max(
    ...data.map((item) => textEm(digits(valueFormatter(item.value)), fontFamily, 800, -0.04)),
  );
  const widestLabel = Math.max(
    ...data.flatMap((item) => [item.label, item.delta ?? ""]).map((text) => textEm(text, fontFamily, 600, -0.02)),
  );
  const number = portrait
    ? Math.min(cell * 0.46, W * 0.2)
    : Math.min((cell * 0.83) / widest, H * 0.2);
  const small = portrait
    ? Math.min(number * 0.46, W * 0.06)
    : Math.min(number * 0.46, H * 0.06, (cell * 0.86) / widestLabel);
  const inset = portrait ? W * 0.04 : cell * 0.07;
  const hasDelta = data.some((item) => item.delta);
  const textHeight = number + small * 1.25 * (hasDelta ? 2 : 1) + inset * 1.2;

  const toneOf = (i: number) => {
    if (data[i].color) return data[i].color;
    if (i === hot) return accentColor ?? ink;
    if (barColor) return barColor;
    const rank = values.filter((value, n) => n !== hot && value < values[i]).length;
    return mixColor(field, ink, 0.1 + (0.22 * rank) / Math.max(1, count - 2));
  };

  const heading = fitBlock({
    text: title ?? "",
    maxWidth: strip ? W * 0.92 : cell * (count - 1) * 0.94 - W * 0.0175,
    maxHeight: H * (portrait ? 0.13 : 0.2),
    maxSize: portrait ? W * 0.14 : H * 0.17,
    lineHeight: 0.98,
    width: (text) => textEm(text, fontFamily),
  });
  const support = fitBlock({
    text: subtitle ?? "",
    maxWidth: strip ? W * 0.92 : cell * (count - 1) * 0.94 - W * 0.0175,
    maxHeight: H * (portrait ? 0.06 : 0.1),
    maxSize: Math.max(heading.size * 0.32, Math.min(W, H) * 0.046),
    lineHeight: 1.2,
    width: (text) => textEm(text, fontFamily, 600, -0.02),
  });
  const titleAt = strip ? 0.1 : T.title;
  const reveal = (at: number) =>
    enterProgress(t, at, 0.55, EASING_SETTLE) *
    (holdSeconds === undefined ? 1 : 1 - enterProgress(t, holdSeconds, 0.3, EASING_CUT_OUT));
  const masked = (lines: string[], shown: number, style: CSSProperties) =>
    lines.map((line) => (
      <div key={line} style={{ overflow: "hidden", whiteSpace: "nowrap", ...style }}>
        <div style={{ transform: `translateY(${(1 - shown) * 125}%)` }}>{line}</div>
      </div>
    ));

  const ticks = showAxis
    ? niceDomain([maxValue ?? largest], { includeZero: true, tickCount: 4 }).ticks.filter(
        (tick) => tick > 0 && tick <= (maxValue ?? largest),
      )
    : [];
  const axisIn = enterProgress(t, 0.3, 0.5) * (1 - leave(0));

  const caption = (item: ChartDatum, i: number, numberColor: string, color: string) => (
    <div style={{ whiteSpace: "nowrap", color }}>
      <div
        style={{
          color: numberColor,
          fontSize: number,
          fontWeight: 800,
          lineHeight: 1,
          letterSpacing: "-0.04em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {valueFormatter(countTo(item.value, progress[i]))}
      </div>
      <div style={{ fontSize: small, fontWeight: 600, lineHeight: 1.25, letterSpacing: "-0.02em" }}>
        {item.label}
        {item.delta ? (
          <span
            style={{
              display: portrait ? "inline" : "block",
              marginLeft: portrait ? "0.45em" : 0,
              opacity: 0.8 * enterProgress(t, T.delta + i * 0.05, 0.4, EASING_SETTLE),
            }}
          >
            {item.delta}
          </span>
        ) : null}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: drift(frame - (2.1 * fps) / speed, fps / speed, 0.005),
          transformOrigin: portrait ? "left top" : "left bottom",
        }}
      >
        {ticks.map((tick) => {
          const at = (tick / scale) * span;
          const fits = Math.min(1, Math.max(0, (span * 0.98 - at) / (span * 0.04)));
          return (
            <div
              key={tick}
              style={{
                position: "absolute",
                opacity: axisIn * fits,
                ...(portrait
                  ? { left: at, top: head, bottom: 0, borderLeft: `${Math.max(1, W * 0.002)}px solid ${mixColor(field, ink, 0.4)}` }
                  : { left: 0, right: 0, bottom: at, borderBottom: `${Math.max(1, H * 0.002)}px solid ${mixColor(field, ink, 0.4)}` }),
              }}
            >
              <div
                style={{
                  position: "absolute",
                  fontSize: Math.min(W, H) * 0.04,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                  ...(portrait ? { bottom: gutter * 0.2, left: "0.3em" } : { right: W * 0.012, bottom: "0.1em" }),
                }}
              >
                {formatAxisValue(tick)}
              </div>
            </div>
          );
        })}

        {data.map((item, i) => {
          const tone = toneOf(i);
          const out = leave(i);
          const size = length(now[i], scale) * (1 - out);
          const numberColor = i === hot ? readableOn(tone, field) : inkOn(tone);
          const key = `${item.label}-${i}`;
          if (portrait) {
            const top = head + (sort ? count - 1 - i : i) * cell;
            const row: CSSProperties = {
              position: "absolute",
              left: inset,
              top: 0,
              height: cell,
              display: "flex",
              alignItems: "center",
              translate: `${-out * W}px 0`,
            };
            // Set twice, so a number keeps its contrast where it outruns the bar.
            return (
              <div key={key} style={{ position: "absolute", top, left: 0, width: W, height: cell }}>
                <div style={row}>{caption(item, i, ink, ink)}</div>
                <div style={{ position: "absolute", left: 0, top: 0, width: size, height: cell + 1, background: tone, overflow: "hidden" }}>
                  <div style={row}>{caption(item, i, numberColor, inkOn(tone))}</div>
                </div>
              </div>
            );
          }
          // A column too short for its own text carries it on top instead.
          const above = length(values[i], settled) < textHeight;
          return (
            <div key={key} style={{ position: "absolute", left: i * cell, bottom: 0, width: cell + 1, height: size }}>
              {above ? (
                <div style={{ position: "absolute", left: inset, bottom: "100%", paddingBottom: inset * 0.4, translate: `0 ${out * textHeight * 1.2 + (1 - Math.min(1, progress[i] * 2)) * textHeight}px` }}>
                  {caption(item, i, ink, ink)}
                </div>
              ) : null}
              <div style={{ position: "absolute", inset: 0, background: tone, overflow: "hidden" }}>
                {above ? null : (
                  <div style={{ position: "absolute", left: inset, top: inset * 0.6 }}>
                    {caption(item, i, numberColor, inkOn(tone))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {title ? (
          <div style={{ position: "absolute", left: W * (portrait ? 0.04 : 0.0175), top: H * (portrait ? 0.05 : 0.04) }}>
            {masked(heading.lines, reveal(titleAt), {
              fontSize: heading.size,
              fontWeight: 800,
              letterSpacing: `${POSTER_TRACKING}em`,
              lineHeight: 0.98,
              paddingBottom: "0.16em",
              marginBottom: "-0.16em",
            })}
            <div style={{ height: heading.size * 0.16 }} />
            {masked(support.lines, reveal(titleAt + 0.16), {
              fontSize: support.size,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
            })}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * The frame is the chart. Columns fill it edge to edge, the leader breaks
 * through the top of the scale, everyone else drops to make room, and the
 * title lands in the space they free. In portrait the columns become rows.
 */
export const AnimatedBarChart: React.FC<AnimatedBarChartProps> = ({
  data,
  maxBars = 6,
  valueFormatter = formatCompactNumber,
  sort = true,
  showAxis = false,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.teal);
  const bars = sort
    ? [...data].sort((a, b) => b.value - a.value).slice(0, maxBars).reverse()
    : data.slice(0, maxBars);
  if (bars.length === 0) return <AbsoluteFill style={{ background: field }} />;

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 2.3],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.7] as const]),
      ]}
    >
      <ChartBody
        {...rest}
        {...{ valueFormatter, sort, showAxis, field, fontFamily, holdSeconds, speed }}
        data={bars}
      />
    </PosterFrame>
  );
};
