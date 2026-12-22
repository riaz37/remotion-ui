import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  balanceLines,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type CaptionBumperProps = {
  /** The line the bumper exists to land. */
  text: string;
  /** Small line above it: segment, chapter, timestamp. */
  eyebrow?: string;
  /** Caps the type, in pixels on a 1280-wide frame. Without it the text fills the frame. */
  maxFontSize?: number;
  /**
   * Seconds before the lines shut like a blind. Omit to hold, which is right
   * inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  backgroundColor?: string;
  /** Band behind the last line. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the card is red. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = { first: 0, stagger: 0.42, arriveFor: 0.5, exitFor: 0.38 } as const;
/** How much taller the newest line is than the ones it has pushed flat. */
const LEAD = 4.5;
/** Height of a line of type in em, ascender to descender. */
const LINE = 0.98;

/**
 * Share of the height each line has. `arrivals` runs 0 to 1 per line, plus one
 * last entry for the moment they even out to their natural heights.
 */
export function lineShares(arrivals: number[], natural: number[]): number[] {
  const settled = arrivals[natural.length] ?? 0;
  const sum = natural.reduce((a, b) => a + b, 0) || 1;
  const pushed = natural.map((_, i) => arrivals[i] * (1 + LEAD * (1 - (arrivals[i + 1] ?? 0))));
  const room = pushed.reduce((a, b) => a + b, 0) || 1;
  return natural.map((size, i) => (pushed[i] / room) * (1 - settled) + (size / sum) * settled);
}

type BodyProps = Required<Pick<CaptionBumperProps, "text" | "accentColor" | "fontFamily" | "speed">> &
  Pick<CaptionBumperProps, "eyebrow" | "maxFontSize" | "holdSeconds"> & { field: string; ground: string };

const BumperBody: React.FC<BodyProps> = ({
  text,
  eyebrow,
  maxFontSize,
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
  const short = Math.min(W, H);
  const display = (copy: string) => textEm(copy, fontFamily);
  const head = eyebrow ? short * 0.11 : 0;
  const room = H - head;
  const cap = maxFontSize === undefined ? Infinity : (maxFontSize * W) / 1280;

  // Enough lines that, at full width, they come out about as tall as the frame.
  const { lines, sizes } = Array.from({ length: 6 }, (_, i) => balanceLines(text, i + 1, display))
    .map((broken) => {
      const fitted = broken.map((line) => Math.min(cap, (W * 0.94) / Math.max(0.01, display(line))));
      const tall = fitted.reduce((a, b) => a + b, 0) * LINE;
      return { lines: broken, sizes: fitted, miss: Math.abs(Math.log(Math.max(1, tall) / room)) };
    })
    .reduce((best, next) => (next.miss < best.miss - 0.01 ? next : best));

  const arrivals = Array.from({ length: lines.length + 1 }, (_, i) =>
    enterProgress(t, T.first + i * T.stagger, T.arriveFor, EASING_SETTLE),
  );
  const shares = lineShares(arrivals, sizes);
  const tall = sizes.reduce((a, b) => a + b, 0) * LINE;
  const block = cap === Infinity ? room : Math.min(room, tall * 1.25);
  const shut = 1 - leaveProgress(t, holdSeconds, 0, T.exitFor);
  const settledAt = ((T.first + lines.length * T.stagger) * fps) / speed;

  return (
    <AbsoluteFill style={{ background: field, color: inkOn(ground), fontFamily, overflow: "hidden" }}>
      {eyebrow ? (
        <div
          style={{
            height: head,
            lineHeight: `${head}px`,
            textAlign: "center",
            fontSize: Math.min(short * 0.052, (W * 0.9) / textEm(eyebrow, fontFamily, 600, -0.025)),
            fontWeight: 600,
            letterSpacing: "-0.025em",
            whiteSpace: "nowrap",
            opacity: enterProgress(t, 0.1, 0.3) * shut,
          }}
        >
          {eyebrow}
        </div>
      ) : null}
      <div
        style={{
          height: room,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {lines.map((line, i) => {
          const height = shares[i] * block * shut;
          const last = i === lines.length - 1 && lines.length > 1;
          return (
            <div
              key={`${line}-${i}`}
              style={{
                height,
                flexShrink: 0,
                overflow: "hidden",
                background: last ? accentColor : undefined,
                color: last ? inkOn(accentColor) : undefined,
              }}
            >
              <div
                style={{
                  width: W,
                  height: sizes[i] * LINE,
                  fontSize: sizes[i],
                  fontWeight: 800,
                  lineHeight: LINE,
                  letterSpacing: `${POSTER_TRACKING}em`,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                  transformOrigin: "center top",
                  transform: `scale(${drift(frame - settledAt, fps / speed, 0.008)}, ${height / (sizes[i] * LINE)})`,
                }}
              >
                {line}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Type under pressure. Each line arrives as tall as the frame allows and
 * squashes the lines before it flat, until the last one lands and they all
 * spring back to fill the card together.
 */
export const CaptionBumper: React.FC<CaptionBumperProps> = ({
  text,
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
  const band = accentColor ?? (theme === "dark" ? POSTER.gold : theme === "light" ? POSTER.red : POSTER.paper);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, T.first + 6 * T.stagger + T.arriveFor],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + T.exitFor] as const]),
      ]}
    >
      <BumperBody
        {...rest}
        {...{ text, field, fontFamily, holdSeconds, speed }}
        accentColor={band}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
