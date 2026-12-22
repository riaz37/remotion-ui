import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { getMediaObjectFitStyle, isVideoSource, type MediaFit } from "@/remotion/lib/media-utils";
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
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type SplitScreenPanel = {
  src: string;
  /** Slab on the panel: "Before", "After", a version, a variant. */
  label?: string;
  fit?: MediaFit;
};

export type SplitScreenProps = {
  left: SplitScreenPanel;
  right: SplitScreenPanel;
  /** Headline above the comparison. */
  title?: string;
  /**
   * Second the divider sets off for the left edge (the top, in portrait),
   * wiping the first panel away to leave the second whole. Omit to hold the split.
   */
  wipeAtSeconds?: number;
  /** Where the divider rests before any wipe, 0 to 1 across the frame. */
  split?: number;
  /** Colour of the field and the title band. */
  backgroundColor?: string;
  /** Colour of the divider and the second panel's label. */
  accentColor?: string;
  theme?: "dark" | "light";
  /** Seconds before both panels close back into the divider. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const BAR_FOR = 0.35;
const OPEN_AT = 0.25;
const OPEN_FOR = 0.7;
const WIPE_FOR = 0.95;
const EXIT_FOR = 0.45;
const WIPE_EASE = Easing.bezier(0.65, 0, 0.35, 1);

/**
 * Where the divider is, 0 to 1 along the split axis, and how far each panel
 * has opened out from it (0 to 1).
 */
export function dividerState(t: number, split: number, wipeAt?: number, holdSeconds?: number) {
  const wipe = wipeAt === undefined ? 0 : enterProgress(t, wipeAt, WIPE_FOR, WIPE_EASE);
  const close = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  return {
    at: interpolate(wipe, [0, 1], [split, 0]),
    bar: enterProgress(t, 0, BAR_FOR, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, EXIT_FOR * 0.6, EXIT_FOR * 0.6)),
    open: enterProgress(t, OPEN_AT, OPEN_FOR, EASING_SETTLE) * (1 - close),
  };
}

type BodyProps = Required<Pick<SplitScreenProps, "left" | "right" | "split" | "fontFamily" | "speed">> &
  Pick<SplitScreenProps, "title" | "wipeAtSeconds" | "holdSeconds"> & { field: string; accent: string };

const SplitBody: React.FC<BodyProps> = ({ left, right, title, split, wipeAtSeconds, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const pad = short * 0.06;

  const head = title ? fitBlock({ text: title, maxWidth: W - pad * 2, maxHeight: short * 0.18, maxSize: short * 0.09, maxLines: 2, width: (s) => textEm(s, fontFamily) }) : undefined;
  const headH = head ? head.lines.length * head.size * 1.02 + pad * 1.4 : 0;
  // The stage is full-bleed below the title band.
  const stage = { x: 0, y: headH, w: W, h: H - headH };
  const along = portrait ? stage.h : stage.w;
  const { at, bar, open } = dividerState(t, Math.min(0.85, Math.max(0.15, split)), wipeAtSeconds, holdSeconds);
  const cut = at * along;
  const barW = short * 0.022;
  const push = drift(frame, fps, 0.016) * interpolate(open, [0, 1], [1.08, 1]);

  // Each panel opens outward from the divider; its media is laid against the
  // whole stage so the wipe reads as one picture replacing the other.
  const firstClip = portrait
    ? `inset(${cut - cut * open}px 0 ${along - cut}px 0)`
    : `inset(0 ${along - cut}px 0 ${cut - cut * open}px)`;
  const secondClip = portrait
    ? `inset(${cut}px 0 ${(along - cut) * (1 - open)}px 0)`
    : `inset(0 ${(along - cut) * (1 - open)}px 0 ${cut}px)`;

  const panel = (p: SplitScreenPanel) => {
    const style = { ...getMediaObjectFitStyle(p.fit ?? "cover"), scale: `${push}` };
    return isVideoSource(p.src) ? <Video src={p.src} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={style} /> : <Img src={p.src} style={style} />;
  };

  const room = (first: boolean) => Math.max(short * 0.2, (first ? cut : along - cut) - pad * 2 - barW);
  const tag = (p: SplitScreenPanel, first: boolean, color: string) => {
    if (!p.label) return null;
    const maxWidth = portrait ? W - pad * 2 : room(first);
    const fit = fitBlock({ text: p.label, maxWidth: maxWidth - short * 0.05, maxHeight: short * 0.15, maxSize: short * 0.07, maxLines: 2, width: (s) => textEm(s, fontFamily) });
    const grow = enterProgress(t, OPEN_AT + OPEN_FOR * 0.55 + (first ? 0 : 0.08), 0.4, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, -0.1, 0.3));
    // Labels face each other across the divider.
    const edge = barW / 2 + pad * 0.6;
    const place: React.CSSProperties = portrait
      ? first
        ? { left: pad, top: stage.y + cut - edge, translate: "0 -100%" }
        : { left: pad, top: stage.y + cut + edge }
      : first
        ? { left: cut - edge, bottom: pad, translate: "-100% 0" }
        : { left: cut + edge, bottom: pad };
    const origin = portrait ? (first ? "bottom" : "top") : first ? "right" : "left";
    const clip = { right: `inset(0 0 0 ${(1 - grow) * 100}%)`, left: `inset(0 ${(1 - grow) * 100}% 0 0)`, top: `inset(0 0 ${(1 - grow) * 100}% 0)`, bottom: `inset(${(1 - grow) * 100}% 0 0 0)` }[origin];
    return (
      <div style={{ position: "absolute", ...place, padding: `${short * 0.018}px ${short * 0.025}px`, background: color, color: inkOn(color), fontSize: fit.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, whiteSpace: "nowrap", clipPath: clip }}>
        {fit.lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ fontFamily }}>
      {head ? (
        <div style={{ position: "absolute", left: pad, right: pad, top: 0, height: headH, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", color: ink, fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, whiteSpace: "nowrap", scale: `${drift(frame, fps, 0.008)}` }}>
          {head.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: stage.x, top: stage.y, width: stage.w, height: stage.h, overflow: "hidden" }}>
        <AbsoluteFill style={{ clipPath: firstClip }}>{panel(left)}</AbsoluteFill>
        <AbsoluteFill style={{ clipPath: secondClip }}>{panel(right)}</AbsoluteFill>
        <div
          style={{
            position: "absolute",
            background: accent,
            ...(portrait
              ? { left: 0, width: W, top: cut - barW / 2, height: barW, scale: `${bar} 1` }
              : { top: 0, height: stage.h, left: cut - barW / 2, width: barW, scale: `1 ${bar}` }),
          }}
        />
      </div>
      {cut - barW > short * 0.2 ? tag(left, true, POSTER.paper) : null}
      {tag(right, false, accent)}
    </AbsoluteFill>
  );
};

/**
 * A before and after, cracked open from one bar. The divider strikes down
 * first, both panels open outward from it, and their labels unroll facing each
 * other across it. With `wipeAtSeconds` the divider then travels to the edge,
 * wiping the first picture away to leave the second whole. Stacks top and
 * bottom in portrait.
 */
export const SplitScreen: React.FC<SplitScreenProps> = ({
  left,
  right,
  title,
  wipeAtSeconds,
  split = 0.5,
  backgroundColor,
  accentColor = POSTER.red,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const blur: [number, number][] = [[OPEN_AT, OPEN_AT + OPEN_FOR * 0.5]];
  if (wipeAtSeconds !== undefined) blur.push([wipeAtSeconds + WIPE_FOR * 0.2, wipeAtSeconds + WIPE_FOR * 0.8]);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={blur}>
      <SplitBody {...{ left, right, title, split, wipeAtSeconds, holdSeconds, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};
