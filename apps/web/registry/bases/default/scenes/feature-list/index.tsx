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

export type FeatureItem = {
  label: string;
  /** Second line under the label. */
  detail?: string;
};

export type FeatureListProps = {
  title?: string;
  /** Small line opposite the title. */
  eyebrow?: string;
  /** Up to five sheets, as plain strings or `{ label, detail }`. */
  items?: (string | FeatureItem)[];
  /** Colour of the last sheet. The ones before it step towards it. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the list sits on gold. */
  theme?: "dark" | "light";
  /**
   * Seconds before the sheets drop out of the frame. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  title: 0.02,
  /** First sheet comes up here. */
  sheets: 0.55,
  stagger: 0.46,
  riseFor: 0.52,
  exitFor: 0.4,
} as const;

/** Share of the stack the newest sheet takes, against 1 for the others. */
const LEAD = 3.2;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Heights of `count` sheets when `lead` of them are up and the newest leads. */
export function stackHeights(count: number, up: number, total: number): number[] {
  if (up <= 0) return Array.from({ length: count }, () => 0);
  // With every sheet up and settled the stack evens out.
  if (up > count) return Array.from({ length: count }, () => total / count);
  const unit = total / (up - 1 + LEAD);
  return Array.from({ length: count }, (_, i) =>
    i < up - 1 ? unit : i === up - 1 ? unit * LEAD : 0,
  );
}

type BodyProps = Required<Pick<FeatureListProps, "accentColor" | "fontFamily" | "speed">> &
  Pick<FeatureListProps, "title" | "eyebrow" | "holdSeconds"> & {
    rows: FeatureItem[];
    field: string;
    ground: string;
  };

const ListBody: React.FC<BodyProps> = ({
  title,
  eyebrow,
  rows,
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
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);
  const count = rows.length;

  const pad = W * (portrait ? 0.06 : 0.035);
  const small = short * 0.048;
  const corner = eyebrow && !portrait ? label(eyebrow) * small + W * 0.04 : 0;
  const block = (maxWidth: number, maxHeight: number) =>
    fitBlock({
      text: title ?? "",
      maxWidth,
      maxHeight,
      maxSize: H * 0.4,
      maxLines: portrait ? 4 : 2,
      lineHeight: 0.98,
      width: display,
    });
  const headed = block(W - pad * 2 - corner, H * (portrait ? 0.14 : 0.15));
  const longest = Math.max(0.01, ...headed.lines.map(display));
  const opened = Math.min((W - pad * 2) / longest, (H * 0.7) / (Math.max(1, headed.lines.length) * 0.98));
  const above = portrait && eyebrow ? small * 1.5 : 0;
  const head = title ? headed.lines.length * headed.size * 0.98 + above + H * 0.075 : eyebrow ? small * 1.2 + H * 0.07 : 0;

  // Sheets: every arrival moves the stack from one arrangement to the next.
  const total = H - head;
  const arrivals = Array.from({ length: count + 1 }, (_, i) =>
    enterProgress(t, T.sheets + i * T.stagger, T.riseFor, EASING_SETTLE),
  );
  const heights = arrivals.reduce<number[]>((current, progress, i) => {
    const next = stackHeights(count, i + 1, total);
    return current.map((height, n) => mix(height, next[n], progress));
  }, stackHeights(count, 0, total));
  const tops = heights.map((_, i) => head + heights.slice(0, i).reduce((a, b) => a + b, 0));

  const even = total / Math.max(1, count);
  const check = short * 0.07;
  const textRoom = W - pad * 3 - check;
  const type = rows.map((row) => {
    const fitted = fitBlock({
      text: row.label,
      maxWidth: textRoom,
      maxHeight: even * (row.detail ? 0.5 : 0.72),
      maxSize: short * 0.15,
      lineHeight: 1,
      width: display,
    });
    return fitted;
  });
  const common = Math.min(...type.map((item) => item.size));
  // Final breaks at the shared size, and the breaks that set a sheet largest
  // while it is the newest. Words travel from one to the other.
  const resting = type.map((item) => ({ lines: item.lines, size: common }));
  const leading = rows.map((row, i) =>
    fitBlock({
      text: row.label,
      maxWidth: W - pad * 2,
      maxHeight: stackHeights(count, i + 1, total)[i] * (row.detail ? 0.6 : 0.76),
      maxSize: short * 0.3,
      maxLines: portrait ? 5 : 3,
      lineHeight: 1,
      width: display,
    }),
  );
  const details = rows.map((row) =>
    fitBlock({
      text: row.detail ?? "",
      maxWidth: textRoom,
      maxHeight: even * 0.36,
      maxSize: Math.min(short * 0.05, common * 0.6),
      lineHeight: 1.2,
      width: label,
    }),
  );

  const settle = enterProgress(t, T.sheets - 0.1, 0.55, EASING_SETTLE);
  const shown = enterProgress(t, T.title, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.1, 0.3));
  const titleSize = count === 0 ? opened : mix(opened, headed.size, settle);
  const titleHeight = titleSize * 0.98 * headed.lines.length;

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: drift(frame - ((T.sheets + count * T.stagger) * fps) / speed, fps / speed, 0.005),
          transformOrigin: "center bottom",
        }}
      >
        {title ? (
          <div
            style={{
              position: "absolute",
              left: pad,
              top: count === 0 ? (H - titleHeight) / 2 : mix((H - titleHeight) / 2, H * 0.035 + above, settle),
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: `${POSTER_TRACKING}em`,
              whiteSpace: "nowrap",
              clipPath: `inset(${(1 - shown) * 100}% -5% -20% -5%)`,
            }}
          >
            {headed.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
        {eyebrow ? (
          <div
            style={{
              position: "absolute",
              top: H * 0.04,
              ...(portrait ? { left: pad } : { right: pad }),
              fontSize: small,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: "-0.025em",
              whiteSpace: "nowrap",
              opacity: shown,
            }}
          >
            {eyebrow}
          </div>
        ) : null}

        {rows.map((row, i) => {
          const tone = mixColor(ground, accentColor, (i + 1) / count);
          const color = inkOn(tone);
          const up = arrivals[i];
          // Words change line sideways first and upwards second, so none of them
          // crosses the line it is joining.
          const pressed = T.sheets + (i + 1) * T.stagger;
          const across = enterProgress(t, pressed, 0.2, EASING_CUT_IN);
          const upwards = enterProgress(t, pressed + 0.13, 0.22, EASING_CUT_IN);
          const size = mix(leading[i].size, common, across);
          const block = mix(leading[i].lines.length * leading[i].size, resting[i].lines.length * common, across);
          // In em, so the words of a line keep their spacing while the size changes.
          const large = placeWords({ ...leading[i], size: 1 }, 1, display, "left");
          const small = placeWords({ ...resting[i], size: 1 }, 1, display, "left");
          const words = resting[i].lines.join(" ").split(" ");
          const ticked = enterProgress(t, T.sheets + (i + 1) * T.stagger + 0.2, 0.34, EASING_SETTLE);
          const drop = leaveProgress(t, holdSeconds, (count - 1 - i) * 0.05, T.exitFor);
          return up > 0 ? (
            <div
              key={`${row.label}-${i}`}
              style={{
                position: "absolute",
                left: -W * 0.02,
                width: W * 1.04,
                top: mix(H, tops[i], up) + drop * (H - tops[i]) * 1.02,
                // Runs on below, so no gap opens while the stack moves.
                height: H,
                background: tone,
                color,
              }}
            >
              <div
                style={{
                  height: Math.max(heights[i], 1),
                  padding: `0 ${pad + W * 0.02}px`,
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  whiteSpace: "nowrap",
                }}
              >
                <div>
                  <div
                    style={{
                      position: "relative",
                      height: block,
                      fontSize: size,
                      fontWeight: 800,
                      lineHeight: 1,
                      letterSpacing: `${POSTER_TRACKING}em`,
                    }}
                  >
                    {words.map((word, n) => (
                      <span
                        key={n}
                        style={{
                          position: "absolute",
                          left: mix(large[n].x, small[n].x, across) * size,
                          top: block / 2 + mix(large[n].y, small[n].y, upwards) * size,
                        }}
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                  {row.detail ? (
                    <div
                      style={{
                        marginTop: "0.4em",
                        fontSize: details[i].size,
                        fontWeight: 600,
                        lineHeight: 1.2,
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {details[i].lines.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
                <svg width={check} height={check} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                  {ticked > 0 ? (
                    <path
                      d="M3 13l6 6L21.5 5.5"
                      stroke={color}
                      strokeWidth={4}
                      pathLength={1}
                      strokeDasharray="1 2"
                      strokeDashoffset={1 - ticked}
                    />
                  ) : null}
                </svg>
              </div>
            </div>
          ) : null;
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * A list built out of full-bleed sheets. Each one comes up over the last and
 * has the frame nearly to itself; the next arrival ticks it off and presses it
 * down to a strip. The scene ends on all of them, the same size.
 */
export const FeatureList: React.FC<FeatureListProps> = ({
  items = [],
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.gold);
  const rows = items.slice(0, 5).map((item) => (typeof item === "string" ? { label: item } : item));

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, T.sheets + rows.length * T.stagger + T.riseFor],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.75] as const]),
      ]}
    >
      <ListBody
        {...rest}
        {...{ rows, accentColor, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
