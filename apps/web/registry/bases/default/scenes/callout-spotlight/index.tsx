import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { clampRectToSafeArea } from "@/remotion/lib/layout";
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

export type SpotlightTarget = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type CalloutSpotlightProps = {
  title: string;
  subtitle?: string;
  /** Short line above the title. */
  kicker?: string;
  /** Region to lift, in source pixels. */
  target: SpotlightTarget;
  /** Screenshot or capture the region is lifted out of. */
  backgroundSrc?: string;
  /** Size the target was measured against. Defaults to the composition. */
  sourceWidth?: number;
  sourceHeight?: number;
  /** How far the rest of the frame is knocked back, 0 to 1. */
  dim?: number;
  /** Colour the rest of the frame is knocked back to. Defaults to ink or paper from `theme`. */
  backgroundColor?: string;
  /** Colour of the outline and the tag. */
  accentColor?: string;
  theme?: "dark" | "light";
  /** Seconds before the tag folds away and the region drops back. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const T = { dim: 0.1, lift: 0.3, tag: 0.75 } as const;
const EXIT_FOR = 0.4;
const LIFT = 0.06;

type Rect = { x: number; y: number; width: number; height: number };
export type TagSide = "right" | "left" | "below" | "above";

/** The side of the target with the most room for a tag of `minW` by `minH`. */
export function tagSide(rect: Rect, W: number, H: number, minW: number, minH: number): TagSide {
  const room: [TagSide, number][] = [
    ["right", (W - rect.x - rect.width) / minW],
    ["left", rect.x / minW],
    ["below", (H - rect.y - rect.height) / minH],
    ["above", rect.y / minH],
  ];
  return room.reduce((best, next) => (next[1] > best[1] ? next : best))[0];
}

/** The target mapped into the composition through the same cover fit the capture gets. */
export function mapTarget(target: SpotlightTarget, W: number, H: number, sw = W, sh = H): Rect {
  const scale = Math.max(W / sw, H / sh);
  const ox = (W - sw * scale) / 2;
  const oy = (H - sh * scale) / 2;
  return clampRectToSafeArea({ x: ox + target.x * scale, y: oy + target.y * scale, width: target.width * scale, height: target.height * scale }, W, H);
}

type BodyProps = Required<Pick<CalloutSpotlightProps, "title" | "target" | "dim" | "fontFamily" | "speed">> &
  Pick<CalloutSpotlightProps, "subtitle" | "kicker" | "backgroundSrc" | "sourceWidth" | "sourceHeight" | "holdSeconds"> & { field: string; accent: string };

const SpotBody: React.FC<BodyProps> = ({ title, subtitle, kicker, target, backgroundSrc, sourceWidth, sourceHeight, dim, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const display = (s: string) => textEm(s, fontFamily);
  const label = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const rect = mapTarget(target, W, H, sourceWidth, sourceHeight);
  const leave = (delay: number) => leaveProgress(t, holdSeconds, delay, EXIT_FOR);

  const knock = enterProgress(t, T.dim, 0.5, EASING_SETTLE) * (1 - leave(0.15));
  const lift = enterProgress(t, T.lift, 0.5, EASING_SETTLE) * (1 - leave(0.1));
  const unfold = enterProgress(t, T.tag, 0.5, EASING_SETTLE) * (1 - leave(0));
  const breathe = drift(frame, fps, 0.01);

  const margin = short * 0.05;
  const gap = short * 0.035;
  const side = tagSide(rect, W, H, short * 0.6, short * 0.3);
  const across = side === "right" || side === "left";
  const tagMaxW = across ? (side === "right" ? W - rect.x - rect.width : rect.x) - gap - margin : W - margin * 2;
  const tagMaxH = across ? H - margin * 2 : (side === "below" ? H - rect.y - rect.height : rect.y) - gap - margin;
  const inner = short * 0.03;
  const textW = Math.max(short * 0.2, tagMaxW - inner * 2);
  const head = fitBlock({ text: title, maxWidth: textW, maxHeight: tagMaxH * 0.6, maxSize: short * 0.085, maxLines: 4, width: display });
  const kick = kicker ? fitBlock({ text: kicker, maxWidth: textW, maxHeight: short * 0.06, maxSize: short * 0.046, maxLines: 1, width: label }) : undefined;
  const sub = subtitle ? fitBlock({ text: subtitle, maxWidth: textW, maxHeight: Math.max(short * 0.06, tagMaxH * 0.3), maxSize: short * 0.05, maxLines: 3, lineHeight: 1.2, width: label }) : undefined;
  const tagH = inner * 2 + (kick ? kick.size * 1.35 : 0) + head.lines.length * head.size * 1.02 + (sub ? sub.lines.length * sub.size * 1.2 + inner * 0.4 : 0);
  const clampY = (y: number) => Math.min(H - margin - tagH, Math.max(margin, y));
  const tagX = side === "right" ? rect.x + rect.width + gap : side === "left" ? undefined : Math.max(margin, Math.min(rect.x, W - margin - textW - inner * 2));
  const tagY = across ? clampY(rect.y + rect.height / 2 - tagH / 2) : side === "below" ? rect.y + rect.height + gap : undefined;
  const fold = { right: `inset(0 ${(1 - unfold) * 100}% 0 0)`, left: `inset(0 0 0 ${(1 - unfold) * 100}%)`, below: `inset(0 0 ${(1 - unfold) * 100}% 0)`, above: `inset(${(1 - unfold) * 100}% 0 0 0)` }[side];
  const slide = (1 - unfold) * short * 0.06 * (side === "right" ? -1 : side === "left" ? 1 : 0);

  const grow = 1 + LIFT * lift;
  const lifted = { x: rect.x - (rect.width * (grow - 1)) / 2, y: rect.y - (rect.height * (grow - 1)) / 2, w: rect.width * grow, h: rect.height * grow };
  const stroke = Math.max(3, short * 0.008);
  const perimeter = 2 * (lifted.w + lifted.h);
  const screenshot = (s: number) => (backgroundSrc ? <Img src={backgroundSrc} style={{ width: "100%", height: "100%", objectFit: "cover", scale: `${s}` }} /> : null);

  return (
    <AbsoluteFill style={{ fontFamily, whiteSpace: "nowrap" }}>
      {screenshot(breathe)}
      {/* The rest of the frame is knocked back toward the field colour. */}
      <AbsoluteFill style={{ background: field, opacity: knock * dim }} />
      {backgroundSrc ? (
        // The region, lifted: the same picture, clipped to the target and scaled from its centre.
        <AbsoluteFill style={{ clipPath: `inset(${lifted.y}px ${W - lifted.x - lifted.w}px ${H - lifted.y - lifted.h}px ${lifted.x}px)` }}>
          <AbsoluteFill style={{ scale: `${grow}`, transformOrigin: `${rect.x + rect.width / 2}px ${rect.y + rect.height / 2}px` }}>{screenshot(breathe)}</AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <rect x={lifted.x} y={lifted.y} width={lifted.w} height={lifted.h} fill="none" stroke={accent} strokeWidth={stroke} strokeDasharray={perimeter} strokeDashoffset={perimeter * (1 - lift)} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: tagX,
          right: side === "left" ? W - rect.x + gap : undefined,
          top: tagY,
          bottom: side === "above" ? H - rect.y + gap : undefined,
          padding: inner,
          background: accent,
          color: inkOn(accent),
          clipPath: fold,
        }}
      >
        <div style={{ translate: `${slide}px 0` }}>
          {kick ? <div style={{ fontSize: kick.size, fontWeight: 600, lineHeight: 1.35, letterSpacing: "-0.02em" }}>{kick.lines[0]}</div> : null}
          <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
            {head.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          {sub ? (
            <div style={{ marginTop: inner * 0.4, fontSize: sub.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {sub.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * A region of a capture, lifted out and tagged. The rest of the frame is
 * knocked back, the region rises slightly out of it while an outline draws
 * round it, and a tag of colour unfolds from its edge on the side with the
 * most room. With `holdSeconds` the tag folds back and the region drops.
 */
export const CalloutSpotlight: React.FC<CalloutSpotlightProps> = ({
  title,
  subtitle,
  kicker,
  target,
  backgroundSrc,
  sourceWidth,
  sourceHeight,
  dim = 0.72,
  backgroundColor,
  accentColor = POSTER.gold,
  theme = "dark",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "light" ? POSTER.paper : POSTER.ink);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <SpotBody {...{ title, subtitle, kicker, target, backgroundSrc, sourceWidth, sourceHeight, dim, holdSeconds, fontFamily, speed }} field={field} accent={accentColor} />
    </PosterFrame>
  );
};
