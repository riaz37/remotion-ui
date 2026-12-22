import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { clampProgress, fitViewBox, getPathDrawStyles, pathLength, samplePath } from "@/remotion/lib/path-utils";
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
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type LogoRevealProps = {
  /** One path, or several drawn in sequence for a multi-stroke mark. */
  pathD: string | string[];
  /** Omit to frame the mark automatically from its bounding box. */
  viewBox?: string;
  /** Mark size in pixels once it stands beside the name. */
  size?: number;
  /** Name that slides out from behind the mark. */
  wordmark?: string;
  tagline?: string;
  stroke?: string;
  /** In the units of the artwork. */
  strokeWidth?: number;
  /** Fill flooded into the mark once the stroke closes. */
  fill?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the mark is drawn on gold. */
  theme?: "dark" | "light";
  /**
   * Seconds before the mark takes the name back and undraws. Omit to leave the
   * lockup up, which is right inside a `TransitionSeries`.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  draw: 0,
  drawFor: 1.15,
  /** The mark steps aside and the name comes out from behind it. */
  lock: 1.2,
  lockFor: 0.6,
  tagline: 1.6,
  exitFor: 0.34,
} as const;

/** How close the camera starts to the pen. */
const ZOOM = 4.2;
const EASING_PEN = Easing.bezier(0.45, 0.1, 0.35, 1);
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Progress of each path when the pen draws them one after the other. */
function penProgress(lengths: number[], progress: number): number[] {
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  return lengths.map((length, i) => {
    const before = lengths.slice(0, i).reduce((a, b) => a + b, 0);
    return clampProgress((progress * total - before) / Math.max(1e-6, length));
  });
}

/** Where the camera looks: the pen, averaged so it never jumps between strokes. */
function penPoint(paths: string[], lengths: number[], progress: number): { x: number; y: number } {
  const points = [-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09].map((offset) => {
    const each = penProgress(lengths, clampProgress(progress + offset));
    const active = each.findIndex((value) => value < 1);
    const index = active < 0 ? paths.length - 1 : active;
    return samplePath(paths[index], each[index]);
  });
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

type BodyProps = Required<Pick<LogoRevealProps, "pathD" | "fontFamily" | "speed">> &
  Pick<
    LogoRevealProps,
    "viewBox" | "size" | "wordmark" | "tagline" | "strokeWidth" | "fill" | "holdSeconds"
  > & { stroke: string; field: string; ink: string };

const LogoBody: React.FC<BodyProps> = ({
  pathD,
  viewBox,
  size,
  wordmark,
  tagline,
  stroke,
  strokeWidth,
  fill,
  field,
  ink,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const paths = (Array.isArray(pathD) ? pathD : [pathD]).filter(Boolean);
  if (paths.length === 0) return <AbsoluteFill style={{ background: field }} />;

  const tight = fitViewBox(paths).split(/[\s,]+/).map(Number);
  const line = strokeWidth ?? Math.max(tight[2], tight[3]) * 0.075;
  const [bx, by, bw, bh] = (viewBox ?? fitViewBox(paths, line * 0.6)).split(/[\s,]+/).map(Number);
  const ratio = bw / Math.max(1e-6, bh);

  // Lockup: side by side in landscape, stacked in portrait.
  const em = wordmark ? textEm(wordmark, fontFamily) : 0;
  const wide = W * (portrait ? 0.88 : 0.86);
  const name = !wordmark
    ? 0
    : portrait
      ? Math.min(wide / em, H * 0.2)
      : size
        ? Math.min((wide - size * ratio * 1.2) / em, H * 0.36)
        : Math.min(wide / (em + ratio * 1.4), H * 0.36);
  const alone = short * (portrait ? 0.66 : 0.62);
  const markHeight = size ?? (wordmark ? (portrait ? short * 0.34 : name * 1.2) : alone);
  const markWidth = markHeight * ratio;
  const gap = portrait ? H * 0.02 : name * 0.18;
  const tag = fitBlock({
    text: tagline ?? "",
    maxWidth: W * 0.86,
    maxHeight: H * 0.12,
    maxSize: short * 0.066,
    lineHeight: 1.2,
    width: (text) => textEm(text, fontFamily, 600, -0.025),
  });
  const tagHeight = tagline ? tag.lines.length * tag.size * 1.2 + H * 0.035 : 0;
  const groupWidth = wordmark && !portrait ? markWidth + gap + em * name : markWidth;
  const groupHeight = wordmark && portrait ? markHeight + gap + name : Math.max(markHeight, name);
  const top = (H - groupHeight - tagHeight) / 2;
  const home = {
    x: portrait || !wordmark ? W / 2 : (W - groupWidth) / 2 + markWidth / 2,
    y: portrait ? top + markHeight / 2 : top + groupHeight / 2,
  };

  const drawn = enterProgress(t, T.draw, T.drawFor, EASING_PEN);
  const erased = leaveProgress(t, holdSeconds, 0.26, T.exitFor);
  const moves = Boolean(wordmark || tagline);
  const locked =
    (moves ? enterProgress(t, T.lock, T.lockFor, EASING_SETTLE) : 0) *
    (1 - leaveProgress(t, holdSeconds, 0, 0.3));
  const each = penProgress(paths.map(pathLength), drawn);
  const pen = penPoint(paths, paths.map(pathLength), drawn);
  // Perceptual zoom: equal ratios per frame, so the pull back has an even speed.
  const away = enterProgress(t, 0.1, T.drawFor + 0.05, Easing.bezier(0.6, 0, 0.25, 1));
  const zoom = ZOOM ** (1 - away);
  const follow = 1 - away;
  const height = mix(alone, markHeight, locked);
  const width = height * ratio;
  const look = {
    x: ((pen.x - bx) / bw - 0.5) * width * zoom * follow,
    y: ((pen.y - by) / bh - 0.5) * height * zoom * follow,
  };
  const at = { x: mix(W / 2, home.x, locked), y: mix(H / 2, home.y, locked) };
  const flood = fill ? enterProgress(t, T.drawFor - 0.1, 0.35) * (1 - erased) : 0;
  const tagIn = enterProgress(t, T.tagline, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.2));

  // The name is only ever visible on the far side of the mark.
  const edge = at.x + width / 2 + gap * 0.4;
  const nameX = portrait ? (W - em * name) / 2 : mix(at.x - em * name, home.x + markWidth / 2 + gap, locked);
  const nameTop = portrait ? top + markHeight + gap : home.y - name / 2;

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: drift(frame - ((T.lock + 0.3) * fps) / speed, fps / speed, 0.01) }}>
        {wordmark && locked > 0 ? (
          <AbsoluteFill
            style={{
              clipPath: portrait
                ? `inset(${at.y + height / 2 + gap * 0.4}px 0 0 0)`
                : `inset(0 0 0 ${edge}px)`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: nameX,
                top: portrait ? mix(nameTop - name * 1.5, nameTop, locked) : nameTop,
                fontSize: name,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
                whiteSpace: "nowrap",
              }}
            >
              {wordmark}
            </div>
          </AbsoluteFill>
        ) : null}

        <svg
          width={width * zoom}
          height={height * zoom}
          viewBox={`${bx} ${by} ${bw} ${bh}`}
          style={{
            position: "absolute",
            overflow: "visible",
            left: at.x - (width * zoom) / 2 - look.x,
            top: at.y - (height * zoom) / 2 - look.y,
          }}
        >
          {paths.map((path, i) => {
            const shown = Math.min(each[i], 1 - erased);
            return (
              <g key={i}>
                {fill ? <path d={path} fill={fill} opacity={flood} /> : null}
                {shown > 0.001 ? (
                  <path
                    d={path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={line}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    {...(shown < 1 ? getPathDrawStyles(shown, path) : {})}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>

        {tagline ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              width: W,
              top: top + groupHeight + H * 0.035,
              textAlign: "center",
              fontSize: tag.size,
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: "-0.025em",
              clipPath: `inset(0 ${(1 - tagIn) * 50}%)`,
            }}
          >
            {tag.lines.map((row) => (
              <div key={row}>{row}</div>
            ))}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * The camera rides the pen. It starts so close that the line is the whole
 * frame, pulls back as the mark is drawn, and then the mark steps aside and
 * the name comes out from behind it.
 */
export const LogoReveal: React.FC<LogoRevealProps> = ({
  stroke,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.gold);
  const ink = inkOn(groundOf(field, theme));

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, T.tagline + 0.3],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.7] as const]),
      ]}
    >
      <LogoBody {...rest} {...{ field, ink, fontFamily, holdSeconds, speed }} stroke={stroke ?? ink} />
    </PosterFrame>
  );
};
