import type { CSSProperties } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { countTo } from "@/remotion/lib/chart-utils";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type StatCardProps = {
  /** The number the counter lands on. */
  value?: number;
  /**
   * What the number is out of. The frame fills to `value / max`. Without it a
   * percentage fills to its own share, and any other number fills the frame.
   */
  max?: number;
  /** Unit after the number, e.g. "%" or "k". */
  suffix?: string;
  /** Unit before the number, e.g. "$". */
  prefix?: string;
  /** Decimal places while counting and at rest. */
  decimals?: number;
  label?: string;
  /** Line under the label: the source, the window, the cohort. */
  caption?: string;
  /**
   * Change against the previous period, e.g. 12 for "+12%". The frame fills to
   * the previous level first, then moves by this much.
   */
  delta?: number;
  /** Unit on the change. With "%" it is relative, with anything else absolute. */
  deltaSuffix?: string;
  backgroundColor?: string;
  /** The part of the frame that is filled. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /**
   * Seconds before the background sweeps the card away. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  fill: 0.04,
  fillFor: 1.15,
  label: 0.4,
  /** Stands at the previous level, then moves to the new one. */
  surge: 1.5,
  surgeFor: 0.5,
  exitFor: 0.45,
} as const;

/** Level of the previous period, from the change since. */
export function previousValue(value: number, delta: number | undefined, deltaSuffix: string): number {
  if (!delta) return value;
  if (deltaSuffix !== "%") return value - delta;
  return delta <= -100 ? value : value / (1 + delta / 100);
}

/** What a full frame stands for. */
export function fullScale(value: number, previous: number, max: number | undefined, suffix: string): number {
  if (max !== undefined && max > 0) return max;
  if (suffix.trim() === "%" && Math.abs(value) <= 100) return 100;
  return Math.max(Math.abs(value), Math.abs(previous), 1e-9);
}

type BodyProps = Required<
  Pick<StatCardProps, "value" | "suffix" | "prefix" | "decimals" | "deltaSuffix" | "accentColor" | "fontFamily" | "speed">
> &
  Pick<StatCardProps, "max" | "label" | "caption" | "delta" | "holdSeconds"> & {
    field: string;
    ground: string;
  };

const StatBody: React.FC<BodyProps> = ({
  value,
  max,
  suffix,
  prefix,
  decimals,
  label,
  caption,
  delta,
  deltaSuffix,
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
  const along = portrait ? H : W;
  const ink = inkOn(ground);

  const previous = previousValue(value, delta, deltaSuffix);
  const full = fullScale(value, previous, max, suffix);
  const fill = enterProgress(t, T.fill, T.fillFor, EASING_SETTLE);
  const surge = previous === value ? 1 : enterProgress(t, T.surge, T.surgeFor, EASING_SETTLE);
  const windUp = previous === value ? 0 : enterProgress(t, T.surge - 0.2, 0.2, EASING_CUT_OUT) * (1 - surge);
  const round = (amount: number) =>
    decimals > 0 ? Number(amount.toFixed(decimals)) : countTo(Math.round(amount), 1);
  const now = surge > 0 ? previous + (value - previous) * surge : previous * fill;
  const share = (amount: number) => Math.min(1, Math.max(0, Math.abs(amount) / full));
  const level = share(now) * along - windUp * along * 0.012 * Math.sign(value - previous);
  const before = share(previous) * along;

  const text = (amount: number) => `${prefix}${round(amount).toFixed(decimals)}${suffix}`;
  const widest = Math.max(
    ...[value, previous].map((amount) => textEm(text(amount).replace(/\d/g, "0"), fontFamily, 800, -0.055)),
  );
  const number = Math.min((W * 0.92) / widest, H * (portrait ? 0.34 : 0.6));
  const fit = (copy: string, size: number, height: number) =>
    fitBlock({
      text: copy,
      maxWidth: W * 0.88,
      maxHeight: height,
      maxSize: size,
      lineHeight: 1.15,
      width: (line) => textEm(line, fontFamily, 600, -0.025),
    });
  const name = fit(label ?? "", short * 0.085, H * 0.16);
  const note = fit(caption ?? "", short * 0.052, H * 0.1);
  const shown = (at: number) => enterProgress(t, at, 0.5, EASING_SETTLE);
  const row = (block: typeof name, at: number): CSSProperties => ({
    fontSize: block.size,
    fontWeight: 600,
    lineHeight: 1.15,
    letterSpacing: "-0.025em",
    clipPath: `inset(0 ${(1 - shown(at)) * 50}%)`,
  });

  const change =
    delta === undefined ? "" : `${delta > 0 ? "+" : delta < 0 ? "\u2212" : ""}${Math.abs(delta)}${deltaSuffix}`;
  const changeSize = short * 0.085;
  const changeRoom = textEm(change, fontFamily) * changeSize + short * 0.06;
  const changeInside = portrait ? level > changeSize * 1.6 : level > changeRoom;
  const changeIn = delta === undefined ? 0 : enterProgress(t, T.surge + 0.08, 0.3);

  const type = (color: string) => (
    <AbsoluteFill
      style={{
        color,
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        whiteSpace: "nowrap",
        scale: drift(frame, fps / speed, 0.008),
      }}
    >
      <div
        style={{
          fontSize: number,
          fontWeight: 800,
          lineHeight: 0.92,
          letterSpacing: "-0.055em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {text(now)}
      </div>
      {label ? (
        <div style={{ ...row(name, T.label), marginTop: H * 0.02 }}>
          {name.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
      {caption ? (
        <div style={{ ...row(note, T.label + 0.12), marginTop: H * 0.012 }}>
          {note.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );

  /** A slice of the frame between two levels. */
  const slice = (from: number, to: number): CSSProperties =>
    portrait
      ? { position: "absolute", left: 0, width: W, bottom: from, height: Math.max(0, to - from) }
      : { position: "absolute", top: 0, height: H, left: from, width: Math.max(0, to - from) };
  const gained = surge > 0 && previous !== value;
  const wipe = leaveProgress(t, holdSeconds, 0, T.exitFor);

  return (
    <AbsoluteFill style={{ background: field, fontFamily, overflow: "hidden" }}>
      {gained && value < previous ? (
        <div style={{ ...slice(level, before), background: mixColor(ground, accentColor, 0.35) }} />
      ) : null}
      {type(ink)}
      <AbsoluteFill
        style={{
          background: accentColor,
          clipPath: portrait
            ? `inset(${H - level}px 0 0 0)`
            : `inset(0 ${W - level}px 0 0)`,
        }}
      >
        {gained && value > previous ? (
          <div style={{ ...slice(before, level), background: mixColor(accentColor, POSTER.ink, 0.2) }} />
        ) : null}
        {type(inkOn(accentColor))}
      </AbsoluteFill>

      {changeIn > 0 ? (
        <div
          style={{
            position: "absolute",
            color: changeInside ? inkOn(accentColor) : ink,
            fontSize: changeSize,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.045em",
            whiteSpace: "nowrap",
            opacity: changeIn,
            ...(portrait
              ? {
                  right: W * 0.05,
                  top: changeInside ? H - level + short * 0.025 : undefined,
                  bottom: changeInside ? undefined : level + short * 0.025,
                }
              : {
                  top: H * 0.045,
                  right: changeInside ? W - level + short * 0.03 : undefined,
                  left: changeInside ? undefined : level + short * 0.03,
                }),
          }}
        >
          {change}
        </div>
      ) : null}

      {wipe > 0 ? <div style={{ ...slice(0, wipe * along), background: field }} /> : null}
    </AbsoluteFill>
  );
};

/**
 * The frame is the meter. Colour fills it to the share the number stands for,
 * with the figure counting on top. Given a change, it stops at the previous
 * level first and then moves by exactly that much. Portrait fills upwards.
 */
export const StatCard: React.FC<StatCardProps> = ({
  value = 98,
  suffix = "%",
  prefix = "",
  decimals = 0,
  label = "Satisfaction",
  deltaSuffix = "%",
  backgroundColor,
  accentColor = POSTER.teal,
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
        [0, 0.9],
        [T.surge - 0.2, T.surge + T.surgeFor],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.6] as const]),
      ]}
    >
      <StatBody
        {...rest}
        {...{ value, suffix, prefix, decimals, label, deltaSuffix, accentColor, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
