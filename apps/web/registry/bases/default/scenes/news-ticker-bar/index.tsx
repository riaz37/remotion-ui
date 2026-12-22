import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type NewsTickerBarProps = {
  /** Headlines cycled through the crawl. */
  headlines: string[];
  /** Standing flag on the left: BREAKING, MARKETS, LIVE. */
  flag?: string;
  /** Second line under the crawl. Omit for a single-line bar. */
  strapline?: string;
  /** Clock or dateline pinned to the right edge. Omit to hide it. */
  timestamp?: string;
  /** Crawl speed, in pixels per second at a 720 px short edge. */
  pixelsPerSecond?: number;
  /** Colour of the flag, and of the sweep that opens and closes the bar. */
  accentColor?: string;
  /** Ink or paper bar. */
  theme?: "dark" | "light";
  /** Seconds before the flag sweeps back across and takes the bar away. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  sweep: 0.32,
  /** The flag pulls back to its own width, uncovering a crawl already moving. */
  settle: 0.3,
  settleFor: 0.55,
  crawl: 0.2,
  exitSweep: 0.3,
  exitWipe: 0.32,
} as const;

/** Where the crawl is, in pixels, given how far it has travelled and one run's width. */
export function crawlOffset(travelled: number, runWidth: number): number {
  return runWidth > 0 ? -(Math.max(0, travelled) % runWidth) : 0;
}

type BodyProps = Required<
  Pick<NewsTickerBarProps, "headlines" | "flag" | "pixelsPerSecond" | "accentColor" | "theme" | "fontFamily" | "speed">
> &
  Pick<NewsTickerBarProps, "strapline" | "timestamp" | "holdSeconds">;

const TickerBody: React.FC<BodyProps> = ({
  headlines,
  flag,
  strapline,
  timestamp,
  pixelsPerSecond,
  accentColor,
  theme,
  holdSeconds,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const bar = theme === "light" ? POSTER.paper : POSTER.ink;
  const ink = inkOn(bar);
  const strapField = mixColor(bar, ink, 0.14);

  const crawlSize = short * 0.05;
  const rowH = crawlSize * 1.9;
  const strapSize = short * 0.045;
  const strapH = strapline ? strapSize * 1.75 : 0;
  const total = rowH + strapH;
  const pad = crawlSize * 0.55;

  const head = (text: string) => textEm(text, fontFamily, 800, POSTER_TRACKING / 2);
  const body = (text: string) => textEm(text, fontFamily, 600, -0.015);
  // The flag never takes more than about a third of the bar; a long one breaks onto two lines.
  const flagFit = flag
    ? fitBlock({ text: flag, maxWidth: W * (H > W ? 0.4 : 0.34) - pad * 2, maxHeight: rowH * 0.9, maxSize: crawlSize, lineHeight: 1, width: head })
    : { lines: [], size: 0 };
  const flagSize = flagFit.size;
  const flagW = flag ? Math.max(0, ...flagFit.lines.map(head)) * flagSize + pad * 2 : 0;
  const stampW = timestamp ? body(timestamp) * strapSize + pad * 2 : 0;

  // Sweep in to full width, pull back to the flag. On the way out, the reverse,
  // then the whole bar leaves through the right edge behind the flag.
  const opened = enterProgress(t, 0, T.sweep, EASING_CUT_IN);
  const settled = enterProgress(t, T.settle, T.settleFor, EASING_SETTLE);
  const reclose = leaveProgress(t, holdSeconds, 0, T.exitSweep);
  const gone = leaveProgress(t, holdSeconds, T.exitSweep, T.exitWipe);
  const coverW = W * opened - (W - flagW) * settled * (1 - reclose);

  const gap = crawlSize * 1.6;
  const widths = headlines.map((line) => body(line) * crawlSize);
  const runWidth = widths.reduce((sum, w) => sum + w + gap, 0);
  const lane = W - flagW - stampW;
  const copies = runWidth > 0 ? Math.ceil(lane / runWidth) + 1 : 0;
  const offset = crawlOffset((t - T.crawl) * pixelsPerSecond * (short / 720), runWidth);

  return (
    <AbsoluteFill style={{ fontFamily, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: W,
          height: total,
          overflow: "hidden",
          clipPath: `inset(0 0 0 ${gone * 100}%)`,
        }}
      >
        {/* Nothing shows past the sweep's leading edge while it opens. */}
        <div style={{ position: "absolute", inset: 0, background: bar, clipPath: `inset(0 ${(1 - opened) * 100}% 0 0)` }}>
          <div
            style={{
              position: "absolute",
              left: flagW,
              top: 0,
              width: lane,
              height: rowH,
              overflow: "hidden",
              color: ink,
              whiteSpace: "nowrap",
            }}
          >
            <div style={{ position: "absolute", left: 0, top: 0, height: rowH, display: "flex", alignItems: "center", translate: `${offset}px` }}>
              {Array.from({ length: copies }, (_, copy) =>
                headlines.map((line, i) => (
                  <div key={`${copy}-${i}`} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                    <span style={{ fontSize: crawlSize, fontWeight: 600, letterSpacing: "-0.015em", width: widths[i], flexShrink: 0 }}>
                      {line}
                    </span>
                    <span style={{ width: gap, display: "flex", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ width: crawlSize * 0.28, height: crawlSize * 0.28, background: accentColor }} />
                    </span>
                  </div>
                )),
              )}
            </div>
          </div>
          {timestamp ? (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                width: stampW,
                height: rowH,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: strapField,
                color: ink,
                fontSize: strapSize,
                fontWeight: 600,
                letterSpacing: "-0.015em",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {timestamp}
            </div>
          ) : null}
          {strapline ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: rowH,
                width: W,
                height: strapH,
                display: "flex",
                alignItems: "center",
                paddingLeft: pad,
                boxSizing: "border-box",
                background: strapField,
                color: ink,
                fontSize: Math.min(strapSize, (W - pad * 2) / Math.max(0.01, body(strapline))),
                fontWeight: 600,
                letterSpacing: "-0.015em",
                whiteSpace: "nowrap",
              }}
            >
              {strapline}
            </div>
          ) : null}
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: Math.max(0, coverW),
            height: total,
            background: accentColor,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: rowH,
              width: flagW,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              color: inkOn(accentColor),
              fontSize: flagSize,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: `${POSTER_TRACKING / 2}em`,
              whiteSpace: "nowrap",
            }}
          >
            {flagFit.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Broadcast ticker. The flag colour sweeps across the whole bar to open it,
 * then pulls back to its own width and uncovers a crawl that is already
 * moving. On the way out it sweeps back across and leaves through the right
 * edge. Transparent around the bar, so lay it over footage.
 */
export const NewsTickerBar: React.FC<NewsTickerBarProps> = ({
  headlines,
  flag = "Breaking",
  pixelsPerSecond = 118,
  accentColor = POSTER.red,
  theme = "dark",
  fontFamily = POSTER_FONT,
  speed = 1,
  ...rest
}) => (
  <PosterFrame background="transparent" fontFamily={fontFamily} speed={speed} blur={[]}>
    <TickerBody {...rest} {...{ headlines, flag, pixelsPerSecond, accentColor, theme, fontFamily, speed }} />
  </PosterFrame>
);
