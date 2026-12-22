import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type RoadmapItem = {
  label: string;
  /** How far along this item is, 0 to 1. Only drawn on lanes with `showProgress`. */
  progress?: number;
};

export type RoadmapLane = {
  title: string;
  items: RoadmapItem[];
  color?: string;
  /** Items set solid: the work is done. */
  done?: boolean;
  /** Items fill up to their progress. */
  showProgress?: boolean;
  /** Items set in outline only: the work has not started. */
  dashed?: boolean;
};

export type RoadmapLanesProps = {
  /** Two to four lanes. */
  lanes?: RoadmapLane[];
  /** Heading above the lanes. Omit to drop it. */
  title?: string;
  /** Second the first lane comes down. */
  startAtSeconds?: number;
  /** Seconds between lanes. */
  laneStaggerSeconds?: number;
  /** Seconds between items inside a lane. */
  itemStaggerSeconds?: number;
  /** How long an item takes to fill to its progress. */
  fillSeconds?: number;
  /**
   * Seconds before the lanes go up out of the frame. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Colour of lanes in progress that have none of their own. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_LANES: RoadmapLane[] = [
  { title: "Shipped", done: true, items: [{ label: "Caption presets" }, { label: "Render API" }, { label: "Theme tokens" }] },
  {
    title: "Building",
    showProgress: true,
    items: [
      { label: "Timeline scrubber", progress: 0.72 },
      { label: "Retry backoff", progress: 0.45 },
      { label: "Waveform atom", progress: 0.28 },
    ],
  },
  { title: "Planned", dashed: true, items: [{ label: "Audio ducking" }, { label: "Team presets" }, { label: "Plugin API" }] },
];

/** How much of each line is filled when `share` of the whole label is. */
export function lineFills(widths: number[], share: number): number[] {
  const total = widths.reduce((a, b) => a + b, 0);
  let left = Math.max(0, Math.min(1, share)) * total;
  return widths.map((width) => {
    const filled = Math.min(width, left);
    left -= filled;
    return width > 0 ? filled / width : 0;
  });
}

type BodyProps = Required<
  Pick<
    RoadmapLanesProps,
    "lanes" | "startAtSeconds" | "laneStaggerSeconds" | "itemStaggerSeconds" | "fillSeconds" | "accentColor" | "fontFamily" | "speed"
  >
> &
  Pick<RoadmapLanesProps, "title" | "holdSeconds"> & { field: string };

const LanesBody: React.FC<BodyProps> = ({
  lanes,
  title,
  startAtSeconds,
  laneStaggerSeconds,
  itemStaggerSeconds,
  fillSeconds,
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
  const short = Math.min(W, H);
  const count = Math.max(1, lanes.length);
  const display = (text: string) => textEm(text, fontFamily);

  const pad = short * 0.045;
  const heading = fitBlock({
    text: title ?? "",
    maxWidth: W - pad * 2,
    maxHeight: H * 0.12,
    maxSize: short * 0.13,
    lineHeight: 1,
    width: display,
  });
  const head = title ? heading.lines.length * heading.size + pad * 1.4 : 0;
  const laneW = portrait ? W : W / count;
  const laneH = portrait ? (H - head) / count : H - head;
  const laneTitle = Math.min(short * 0.075, ...lanes.map((lane) => (laneW - pad * 2) / display(lane.title)));
  const titleRoom = laneTitle * 1.5 + pad * 0.6;
  const most = Math.max(1, ...lanes.map((lane) => lane.items.length));
  const itemRoom = portrait ? laneH - titleRoom - pad * 0.6 : laneH - titleRoom - pad;
  const fitted = lanes.map((lane) =>
    lane.items.map((item) =>
      fitBlock({
        text: item.label,
        maxWidth: (portrait ? (W - pad * 2) * 0.82 : laneW - pad * 2) * (lane.showProgress ? 0.8 : 1),
        maxHeight: (itemRoom / most) * 0.82,
        maxSize: short * 0.1,
        maxLines: 3,
        lineHeight: 1,
        width: display,
      }),
    ),
  );
  const size = Math.min(...fitted.flat().map((item) => item.size));
  const stroke = Math.max(1.5, size * 0.034);
  const percent = Math.min(short * 0.05, size * 0.55);
  const palette = [POSTER.teal, accentColor, POSTER.red, POSTER.paper];
  const shown = enterProgress(t, 0, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.35, 0.3));

  return (
    <AbsoluteFill style={{ background: field, fontFamily, overflow: "hidden", whiteSpace: "nowrap" }}>
      {title ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: pad * 0.7,
            color: inkOn(field),
            fontSize: heading.size,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: `${POSTER_TRACKING}em`,
            clipPath: `inset(0 ${(1 - shown) * 100}% -20% 0)`,
          }}
        >
          {heading.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}

      {lanes.map((lane, l) => {
        const tone = lane.color ?? palette[l % palette.length];
        const ink = inkOn(tone);
        const at = startAtSeconds + l * laneStaggerSeconds;
        const down = enterProgress(t, at, 0.5, EASING_SETTLE);
        const up = leaveProgress(t, holdSeconds, l * 0.07, 0.45);
        return (
          <div
            key={`${lane.title}-${l}`}
            style={{
              position: "absolute",
              left: portrait ? 0 : l * laneW,
              top: head + (portrait ? l * laneH : 0),
              width: laneW,
              height: laneH,
              background: tone,
              color: ink,
              boxSizing: "border-box",
              padding: `${pad * 0.6}px ${pad}px`,
              clipPath: portrait
                ? `inset(0 ${(1 - down) * 100}% 0 0)`
                : `inset(0 0 ${(1 - down) * 100}% 0)`,
              translate: `0 ${-up * (head + laneH + (portrait ? l * laneH : 0)) * 1.05}px`,
            }}
          >
            <div
              style={{
                height: titleRoom - pad * 0.6,
                fontSize: laneTitle,
                fontWeight: 600,
                lineHeight: 1.2,
                letterSpacing: "-0.025em",
              }}
            >
              {lane.title}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: size * 0.32 }}>
              {lane.items.map((item, i) => {
                const { lines } = fitted[l][i];
                const arrive = enterProgress(t, at + 0.25 + i * itemStaggerSeconds, 0.4, EASING_SETTLE);
                const outline = lane.dashed || lane.showProgress;
                const progress = lane.showProgress ? Math.max(0, Math.min(1, item.progress ?? 0)) : 0;
                const fill =
                  progress * enterProgress(t, at + 0.65 + i * itemStaggerSeconds, fillSeconds, EASING_CUT_OUT);
                const fills = lineFills(lines.map(display), fill);
                return (
                  <div
                    key={`${item.label}-${i}`}
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: pad * 0.4,
                      clipPath: `inset(-10% ${(1 - arrive) * 100}% -10% 0)`,
                    }}
                  >
                    <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.04, letterSpacing: `${POSTER_TRACKING}em` }}>
                      {lines.map((line, n) => (
                        <div key={line} style={{ position: "relative" }}>
                          <span
                            style={
                              outline
                                ? { color: "transparent", WebkitTextStroke: `${stroke}px ${ink}` }
                                : undefined
                            }
                          >
                            {line}
                          </span>
                          {lane.showProgress && fills[n] > 0 ? (
                            <span
                              style={{
                                position: "absolute",
                                left: 0,
                                top: 0,
                                clipPath: `inset(-10% ${(1 - fills[n]) * 100}% -10% 0)`,
                              }}
                            >
                              {line}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    {lane.showProgress ? (
                      <div
                        style={{
                          fontSize: percent,
                          fontWeight: 600,
                          lineHeight: 1.6,
                          letterSpacing: "-0.025em",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {Math.round(fill * 100)}%
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Progress you read in the words themselves. Each lane comes down in its own
 * colour: shipped work is set solid, work in progress fills its letters up to
 * how far along it is, and planned work is only an outline.
 */
export const RoadmapLanes: React.FC<RoadmapLanesProps> = ({
  lanes = DEFAULT_LANES,
  title = "What we are building",
  startAtSeconds = 0.42,
  laneStaggerSeconds = 0.3,
  itemStaggerSeconds = 0.12,
  fillSeconds = 0.9,
  accentColor = POSTER.gold,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
}) => {
  const field =
    backgroundColor ?? (theme === "light" ? POSTER.paper : POSTER.ink);
  const list = lanes.slice(0, 4);
  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [startAtSeconds, startAtSeconds + list.length * laneStaggerSeconds + 0.5],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.75] as const]),
      ]}
    >
      <LanesBody
        {...{ title, startAtSeconds, laneStaggerSeconds, itemStaggerSeconds, fillSeconds, accentColor }}
        {...{ field, fontFamily, holdSeconds, speed }}
        lanes={list}
      />
    </PosterFrame>
  );
};
