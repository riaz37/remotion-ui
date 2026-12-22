import { Video } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { getMediaObjectFitStyle, isVideoSource, type MediaFit } from "@/remotion/lib/media-utils";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type MediaFrameProps = {
  src: string;
  /** Headline carried above the frame by the top leaf. */
  title?: string;
  /** Supporting line carried below the frame by the bottom leaf. */
  caption?: string;
  /** Short line above the title: chapter, source, timestamp. */
  eyebrow?: string;
  fit?: MediaFit;
  /**
   * Aspect the frame itself is cut to. The frame is sized to this and centred,
   * so `contain` media fills it instead of sitting in a letterbox.
   */
  aspect?: number;
  /** Corner radius in composition pixels. Square by default. */
  radius?: number;
  /** Second the leaves start to part. */
  openAtSeconds?: number;
  /** Colour of the leaves. Defaults to paper or ink from `theme`. */
  backgroundColor?: string;
  /** Eyebrow colour, used where it reads on the leaves. */
  accentColor?: string;
  theme?: "dark" | "light";
  /**
   * Seconds before the leaves close over the media again. Omit to hold: inside
   * a `TransitionSeries` the transition covers the tail.
   */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const OPEN_FOR = 0.75;
const CLOSE_FOR = 0.45;

/** How far the leaves have parted, 0 shut to 1 open. */
export function leafOpen(t: number, openAt: number, holdSeconds?: number): number {
  return enterProgress(t, openAt, OPEN_FOR, EASING_SETTLE) - leaveProgress(t, holdSeconds, 0, CLOSE_FOR);
}

/** The frame cut to `aspect` inside a box, as large as it fits. */
export function frameSize(boxW: number, boxH: number, aspect: number): { w: number; h: number } {
  const w = Math.max(0, Math.min(boxW, boxH * aspect));
  return { w, h: w / Math.max(0.01, aspect) };
}

type BodyProps = Required<Pick<MediaFrameProps, "src" | "fit" | "aspect" | "openAtSeconds" | "fontFamily" | "speed">> &
  Pick<MediaFrameProps, "title" | "caption" | "eyebrow" | "radius" | "holdSeconds"> & { field: string; accent: string };

const FrameBody: React.FC<BodyProps> = ({ src, title, caption, eyebrow, fit, aspect, radius = 0, openAtSeconds, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);

  const pad = short * 0.07;
  const gap = short * 0.035;
  const boxW = W - pad * 2;
  const head = title ? fitBlock({ text: title, maxWidth: boxW, maxHeight: short * 0.24, maxSize: short * 0.12, maxLines: 2, width: display }) : undefined;
  const eye = eyebrow ? fitBlock({ text: eyebrow, maxWidth: boxW, maxHeight: short * 0.06, maxSize: short * 0.048, maxLines: 1, width: label }) : undefined;
  const cap = caption ? fitBlock({ text: caption, maxWidth: boxW, maxHeight: short * 0.13, maxSize: short * 0.052, maxLines: 2, lineHeight: 1.2, width: label }) : undefined;
  const headH = (head ? head.lines.length * head.size * 1.02 : 0) + (eye ? eye.size * 1.3 : 0);
  const capH = cap ? cap.lines.length * cap.size * 1.2 : 0;
  const headRoom = headH ? headH + gap : 0;
  const capRoom = capH ? capH + gap : 0;
  const box = frameSize(boxW, H - pad * 2 - headRoom - capRoom, aspect);
  // The frame sits where the bands leave it; the bands hug it.
  const top = (H - box.h) / 2 + (headRoom - capRoom) / 2;
  const mid = top + box.h / 2;
  const open = leafOpen(t, openAtSeconds, holdSeconds);
  const half = (box.h / 2) * open;
  const push = interpolate(open, [0, 1], [1.14, 1]) * drift(frame, fps, 0.014);
  const breathe = drift(frame, fps, 0.008);
  const fitStyle = { ...getMediaObjectFitStyle(fit), scale: `${push}` };

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap" }}>
      <div
        style={{
          position: "absolute",
          left: (W - box.w) / 2,
          top,
          width: box.w,
          height: box.h,
          overflow: "hidden",
          borderRadius: radius,
          // The media only exists between the leaves.
          clipPath: `inset(${box.h / 2 - half}px 0 ${box.h / 2 - half}px 0)`,
          background: ink,
        }}
      >
        {isVideoSource(src) ? (
          <Video src={src} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={fitStyle} />
        ) : (
          <Img src={src} style={fitStyle} />
        )}
      </div>
      {head || eye ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: mid - half - gap, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", scale: `${breathe}`, transformOrigin: "50% 100%" }}>
          {eye ? (
            <div style={{ fontSize: eye.size, fontWeight: 600, lineHeight: 1.3, color: readableOn(field, accent), letterSpacing: "-0.02em" }}>{eye.lines[0]}</div>
          ) : null}
          {head ? (
            <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, textAlign: "center" }}>
              {head.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {cap ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: mid + half + gap, display: "flex", flexDirection: "column", alignItems: "center", fontSize: cap.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em", scale: `${breathe}`, transformOrigin: "50% 0%" }}>
          {cap.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * One piece of media, presented between two leaves of colour. The scene opens
 * as a title card; the leaves part along the frame's centre line, carrying the
 * title up and the caption down, and the media is there between them under a
 * slow push. With `holdSeconds` the leaves close over it again.
 */
export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  title,
  caption,
  eyebrow,
  fit = "cover",
  aspect = 16 / 9,
  radius,
  openAtSeconds = 0.35,
  backgroundColor,
  accentColor = POSTER.red,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[[openAtSeconds, openAtSeconds + OPEN_FOR * 0.6]]}>
      <FrameBody {...{ src, title, caption, eyebrow, fit, aspect, radius, openAtSeconds, holdSeconds, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};
