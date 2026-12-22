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
import { drift, enterProgress } from "@/remotion/lib/timing";

export type CountdownTimerProps = {
  /** Seconds on the clock when the scene opens. */
  from?: number;
  /**
   * How one number replaces the last: a hand sweeping round the whole frame,
   * or the next number dropping in and pushing the last one out.
   */
  variant?: "ring" | "numeric";
  /** Line above the number, e.g. "Starting in". */
  label?: string;
  /** Shown once the clock reaches zero. Omit to hold on `0`. */
  zeroLabel?: string;
  /** Seconds to wait before the clock starts running. */
  startDelaySeconds?: number;
  backgroundColor?: string;
  /** Takes turns with the background, and fills the frame at zero. */
  accentColor?: string;
  /** Replaces the accent over the last `urgentUnder` seconds. */
  urgentColor?: string;
  urgentUnder?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /**
   * Seconds before the hand sweeps the scene away. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Part of each second the hand spends moving. The rest is for reading. */
const SWEEP = 0.62;
const EXIT_FOR = 0.5;
const TICK = Easing.bezier(0.6, 0, 0.25, 1);

/** The number on the clock, and how far the next one has replaced it. */
export function clockAt(remaining: number): { shown: number; turn: number } {
  if (remaining <= 0) return { shown: 0, turn: 0 };
  const shown = Math.ceil(remaining);
  const left = remaining - (shown - 1);
  return { shown, turn: Math.max(0, 1 - left / SWEEP) };
}

/** Clip for the part of the frame a hand has passed, clockwise from the top. */
function sector(turn: number, width: number, height: number): string {
  const reach = Math.hypot(width, height);
  const steps = Math.max(2, Math.ceil(turn * 24));
  const rim = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (turn * i * 2 * Math.PI) / steps;
    return `${width / 2 + Math.sin(angle) * reach}px ${height / 2 - Math.cos(angle) * reach}px`;
  });
  return `polygon(${width / 2}px ${height / 2}px, ${rim.join(", ")})`;
}

type BodyProps = Required<
  Pick<
    CountdownTimerProps,
    "from" | "variant" | "startDelaySeconds" | "accentColor" | "urgentColor" | "urgentUnder" | "fontFamily" | "speed"
  >
> &
  Pick<CountdownTimerProps, "label" | "zeroLabel" | "holdSeconds"> & { field: string; ground: string };

const ClockBody: React.FC<BodyProps> = ({
  from,
  variant,
  label,
  zeroLabel,
  startDelaySeconds,
  accentColor,
  urgentColor,
  urgentUnder,
  field,
  ground,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const remaining = Math.max(0, from - Math.max(0, t - startDelaySeconds));
  const { shown, turn } = clockAt(remaining);
  const moved = TICK(turn);
  const opened = startDelaySeconds > 0 ? enterProgress(t, 0, Math.min(0.45, startDelaySeconds), TICK) : 1;
  const left = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  const display = (text: string) => textEm(text, fontFamily);
  const top = label ? H * 0.16 : H * 0.04;
  // One size for the whole run, so a number never resizes as digits drop off.
  const widest = display("0".repeat(String(Math.ceil(from)).length));
  const digits = Math.min((W * 0.86) / widest, ((H - top) * 0.98) / 0.86);
  const caption = fitBlock({
    text: label ?? "",
    maxWidth: W * 0.88,
    maxHeight: H * 0.1,
    maxSize: short * 0.085,
    lineHeight: 1,
    width: (text) => textEm(text, fontFamily, 600, -0.025),
  });
  const final = fitBlock({
    text: zeroLabel ?? "0",
    maxWidth: W * 0.88,
    maxHeight: H * 0.86,
    maxSize: zeroLabel ? H : digits,
    maxLines: 3,
    lineHeight: 0.9,
    width: display,
  });

  const face = (number: number) => {
    const zero = number === 0;
    const tone = zero ? accentColor : number % 2 === 0 ? field : number <= urgentUnder ? urgentColor : accentColor;
    const color = tone === field ? inkOn(ground) : inkOn(tone);
    const grow = zero
      ? drift(frame - ((startDelaySeconds + from) * fps) / speed, fps / speed, 0.01)
      : 1 + (number - remaining) * 0.025;
    return (
      <AbsoluteFill style={{ background: tone, color, textAlign: "center", whiteSpace: "nowrap" }}>
        {label && !(zero && zeroLabel) ? (
          <div
            style={{
              position: "absolute",
              top: H * 0.05,
              width: W,
              fontSize: caption.size,
              fontWeight: 600,
              lineHeight: 1,
              letterSpacing: "-0.025em",
            }}
          >
            {caption.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
        <AbsoluteFill
          style={{
            top: zero && zeroLabel ? 0 : top,
            height: zero && zeroLabel ? H : H - top,
            justifyContent: "center",
            fontSize: zero ? final.size : digits,
            fontWeight: 800,
            lineHeight: zero && zeroLabel ? 0.9 : 0.86,
            letterSpacing: `${POSTER_TRACKING}em`,
            fontVariantNumeric: "tabular-nums",
            scale: grow,
          }}
        >
          {zero ? final.lines.map((line) => <div key={line}>{line}</div>) : number}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  };

  const hand = (amount: number, color: string) =>
    amount > 0 && amount < 1 ? (
      <div
        style={{
          position: "absolute",
          left: W / 2 - short * 0.005,
          bottom: H / 2,
          width: short * 0.01,
          height: Math.hypot(W, H),
          background: color,
          transformOrigin: "center bottom",
          rotate: `${amount * 360}deg`,
        }}
      />
    ) : null;

  const drop = variant === "numeric";
  return (
    <AbsoluteFill style={{ background: field, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={
          drop
            ? { translate: `0 ${(left - (1 - opened)) * H}px` }
            : { clipPath: opened < 1 ? sector(opened, W, H) : undefined }
        }
      >
        <AbsoluteFill style={drop ? { translate: `0 ${moved * H}px` } : undefined}>{face(shown)}</AbsoluteFill>
        {moved > 0 ? (
          <AbsoluteFill
            style={drop ? { translate: `0 ${(moved - 1) * H}px` } : { clipPath: sector(moved, W, H) }}
          >
            {face(shown - 1)}
          </AbsoluteFill>
        ) : null}
        {drop ? null : hand(moved, POSTER.ink)}
      </AbsoluteFill>
      {!drop && left > 0 ? (
        <AbsoluteFill style={{ background: field, clipPath: sector(left, W, H) }} />
      ) : null}
      {drop ? null : hand(left > 0 ? left : opened, inkOn(ground))}
    </AbsoluteFill>
  );
};

/**
 * The frame is the clock face. Once a second a hand goes round the whole of it
 * and leaves the next number behind on the next colour. `numeric` drops each
 * number in on top of the last instead.
 */
export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  from = 5,
  variant = "ring",
  startDelaySeconds = 0.35,
  backgroundColor,
  accentColor = POSTER.gold,
  urgentColor = POSTER.red,
  urgentUnder = 3,
  fontFamily = POSTER_FONT,
  theme = "light",
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  // The hand is sharp by nature; only falling numbers need blur.
  const falls =
    variant === "numeric"
      ? Array.from({ length: Math.ceil(from) }, (_, i) => {
          const lands = startDelaySeconds + from - i;
          return [lands - SWEEP, lands] as const;
        })
      : [];

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        ...falls,
        ...(holdSeconds === undefined || variant === "ring"
          ? []
          : [[holdSeconds, holdSeconds + EXIT_FOR] as const]),
      ]}
    >
      <ClockBody
        {...rest}
        {...{ from, variant, startDelaySeconds, accentColor, urgentColor, urgentUnder, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
