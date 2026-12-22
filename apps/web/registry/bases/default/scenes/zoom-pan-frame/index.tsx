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
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type FocalPoint = {
  /** Horizontal focus, 0 (left edge) to 1 (right edge). */
  x?: number;
  /** Vertical focus, 0 (top edge) to 1 (bottom edge). */
  y?: number;
  /** Zoom at this end of the move. 1 is the untouched frame. */
  scale?: number;
};

export type ZoomPanFrameProps = {
  src: string;
  fit?: MediaFit;
  /** Where the move starts. */
  from?: FocalPoint;
  /** Where the move lands. */
  to?: FocalPoint;
  /**
   * Length of the move in frames. Defaults to the whole composition minus a
   * short settle, so the shot arrives rather than stopping dead on the cut.
   */
  moveInFrames?: number;
  /** Slab that unrolls once the move lands: location, source, timestamp. */
  label?: string;
  /** Crop marks that close in on the subject ahead of the camera. */
  showMarks?: boolean;
  backgroundColor?: string;
  /** Colour of the crop marks and the label. */
  accentColor?: string;
  /** Seconds before the marks open back out and the label rolls up. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_FROM: Required<FocalPoint> = { x: 0.5, y: 0.5, scale: 1 };
const DEFAULT_TO: Required<FocalPoint> = { x: 0.5, y: 0.5, scale: 1.24 };
const MOVE_EASE = Easing.bezier(0.45, 0, 0.2, 1);
const EXIT_FOR = 0.4;

const resolve = (point: FocalPoint | undefined, fallback: Required<FocalPoint>): Required<FocalPoint> => ({
  x: Math.min(1, Math.max(0, point?.x ?? fallback.x)),
  y: Math.min(1, Math.max(0, point?.y ?? fallback.y)),
  scale: Math.max(1, point?.scale ?? fallback.scale),
});

/**
 * The crop marks' box in pixels: the whole frame inside `inset` at 0, closing
 * to a box around the focal point at 1. The marks run ahead of the camera.
 */
export function marksBox(progress: number, W: number, H: number, focus: { x: number; y: number }, inset: number) {
  const short = Math.min(W, H);
  const w = interpolate(progress, [0, 1], [W - inset * 2, short * 0.62]);
  const h = interpolate(progress, [0, 1], [H - inset * 2, short * 0.46]);
  const cx = interpolate(progress, [0, 1], [W / 2, Math.min(W - inset - w / 2, Math.max(inset + w / 2, focus.x * W))]);
  const cy = interpolate(progress, [0, 1], [H / 2, Math.min(H - inset - h / 2, Math.max(inset + h / 2, focus.y * H))]);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

type BodyProps = Required<Pick<ZoomPanFrameProps, "src" | "fit" | "showMarks" | "fontFamily" | "speed">> &
  Pick<ZoomPanFrameProps, "from" | "to" | "moveInFrames" | "label" | "holdSeconds"> & { accent: string };

const PanBody: React.FC<BodyProps> = ({ src, fit, from, to, moveInFrames, label, showMarks, holdSeconds, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H, durationInFrames } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const start = resolve(from, DEFAULT_FROM);
  const end = resolve(to, DEFAULT_TO);
  const moveFor = (moveInFrames ?? Math.max(durationInFrames - fps * 0.4, 1)) / fps;
  const progress = enterProgress(t, 0, moveFor, MOVE_EASE);
  const originX = interpolate(progress, [0, 1], [start.x, end.x]);
  const originY = interpolate(progress, [0, 1], [start.y, end.y]);
  // Perceived size grows with the square of the factor; interpolating in area
  // keeps a long push even.
  const scale = interpolate(progress, [0, 1], [start.scale, end.scale], { output: "perceptual-scale" });
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  const inset = short * 0.06;
  // The marks land on the subject at 70% of the move, before the camera does.
  const aim = enterProgress(t, moveFor * 0.08, moveFor * 0.62, EASING_SETTLE) * (1 - leave);
  const box = marksBox(aim, W, H, { x: end.x, y: end.y }, inset);
  const arm = short * 0.06;
  const stroke = Math.max(3, short * 0.009);

  const tagAt = moveFor * 0.62;
  const unroll = enterProgress(t, tagAt, 0.45, EASING_SETTLE) * (1 - leave);
  const tagPad = { y: short * 0.015, x: short * 0.022 };
  const tag = label ? fitBlock({ text: label, maxWidth: W - inset * 2 - tagPad.x * 2, maxHeight: short * 0.15, maxSize: short * 0.06, maxLines: 2, width: (s) => textEm(s, fontFamily) }) : undefined;
  const tagW = tag ? Math.max(...tag.lines.map((l) => textEm(l, fontFamily))) * tag.size + tagPad.x * 2 : 0;
  const tagH = tag ? tag.lines.length * tag.size * 1.02 + tagPad.y * 2 : 0;
  // Under the marks' left foot, slid in from the frame edge when it would run off.
  const tagLeft = Math.max(inset, Math.min(box.x, W - inset - tagW));
  const tagTop = box.y + box.h + stroke + tagH < H - inset * 0.5 ? box.y + box.h + stroke : box.y + box.h - tagH - stroke;
  const style = { ...getMediaObjectFitStyle(fit), scale: `${scale}`, transformOrigin: `${originX * 100}% ${originY * 100}%` };

  const corner = (cx: number, cy: number, dx: number, dy: number) => (
    <path key={`${dx}${dy}`} d={`M ${cx} ${cy + dy * arm} L ${cx} ${cy} L ${cx + dx * arm} ${cy}`} fill="none" stroke={accent} strokeWidth={stroke} strokeLinecap="square" />
  );

  return (
    <AbsoluteFill style={{ fontFamily }}>
      {isVideoSource(src) ? <Video src={src} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={style} /> : <Img src={src} style={style} />}
      {showMarks ? (
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {corner(box.x, box.y, 1, 1)}
          {corner(box.x + box.w, box.y, -1, 1)}
          {corner(box.x, box.y + box.h, 1, -1)}
          {corner(box.x + box.w, box.y + box.h, -1, -1)}
        </svg>
      ) : null}
      {tag && unroll > 0 ? (
        <div style={{ position: "absolute", left: tagLeft, top: tagTop, padding: `${tagPad.y}px ${tagPad.x}px`, background: accent, color: inkOn(accent), fontSize: tag.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - unroll) * 100}% 0 0)` }}>
          {tag.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * A camera move on a still, driven by focal points rather than pixel offsets.
 * Crop marks start at the frame's edges and close in on the subject ahead of
 * the camera, which follows them in; once the move lands a label unrolls
 * under the marks. The move settles before the cut instead of stopping dead.
 */
export const ZoomPanFrame: React.FC<ZoomPanFrameProps> = ({
  src,
  fit = "cover",
  from,
  to,
  moveInFrames,
  label,
  showMarks = true,
  backgroundColor = POSTER.ink,
  accentColor = POSTER.gold,
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => (
  <PosterFrame background={backgroundColor} fontFamily={fontFamily} speed={speed} blur={[]}>
    <PanBody {...{ src, fit, from, to, moveInFrames, label, showMarks, holdSeconds, fontFamily, speed }} accent={accentColor} />
  </PosterFrame>
);
