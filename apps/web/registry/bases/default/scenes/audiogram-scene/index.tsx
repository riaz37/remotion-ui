import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { useAudioBands } from "@/remotion/lib/audio-viz-utils";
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

export type AudiogramSceneProps = {
  /** Audio the skyline is drawn from. */
  src: string;
  title?: string;
  subtitle?: string;
  logoSrc?: string;
  logoSize?: number;
  /** Colour of the skyline. */
  accentColor?: string;
  backgroundColor?: string;
  /** Number of columns in the skyline. */
  bars?: number;
  /** Seconds before the skyline sinks and the title wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const EXIT_FOR = 0.45;

/**
 * Height of a column, 0 to 1 of the skyline's room: the band's level once
 * `rise` has lifted the skyline off the floor, never quite flat.
 */
export function columnHeight(level: number, rise: number): number {
  return Math.max(0.04, Math.min(1, level)) * Math.max(0, Math.min(1, rise));
}

type BodyProps = Required<Pick<AudiogramSceneProps, "src" | "bars" | "fontFamily" | "speed">> &
  Pick<AudiogramSceneProps, "title" | "subtitle" | "logoSrc" | "logoSize" | "holdSeconds"> & { field: string; accent: string };

const SkylineBody: React.FC<BodyProps> = ({ src, title, subtitle, logoSrc, logoSize, bars, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const color = readableOn(field, accent, POSTER.gold, POSTER.red);
  const pad = short * 0.07;
  const { bands } = useAudioBands({ src, bandCount: bars });

  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const rise = enterProgress(t, 0.15, 0.6, EASING_SETTLE) * (1 - leave);
  const wipe = enterProgress(t, 0.05, 0.55, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.1, EXIT_FOR));
  const skyH = H * (portrait ? 0.38 : 0.42);
  const logo = logoSrc ? logoSize ?? short * 0.1 : 0;
  const textTop = pad + (logo ? logo + pad * 0.5 : 0);
  const textRoom = H - skyH - textTop - pad * 0.6;
  const head = title ? fitBlock({ text: title, maxWidth: W - pad * 2, maxHeight: textRoom * (subtitle ? 0.72 : 1), maxSize: short * 0.16, maxLines: 3, lineHeight: 0.98, width: (s) => textEm(s, fontFamily) }) : undefined;
  const sub = subtitle ? fitBlock({ text: subtitle, maxWidth: W - pad * 2, maxHeight: textRoom * 0.26, maxSize: short * 0.055, maxLines: 2, lineHeight: 1.2, width: (s) => textEm(s, fontFamily, 600, -0.02) }) : undefined;
  const gap = Math.max(2, (W / bars) * 0.14);
  const colW = (W - gap * (bars - 1)) / bars;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap" }}>
      {logoSrc ? <Img src={logoSrc} style={{ position: "absolute", left: pad, top: pad, width: logo, height: logo, objectFit: "contain", opacity: wipe }} /> : null}
      <div style={{ position: "absolute", left: pad, right: pad, top: textTop, height: textRoom, display: "flex", flexDirection: "column", justifyContent: "flex-end", clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`, scale: `${drift(frame, fps, 0.008)}`, transformOrigin: "0% 100%" }}>
        {head ? (
          <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 0.98, letterSpacing: `${POSTER_TRACKING}em` }}>
            {head.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
        {sub ? (
          <div style={{ marginTop: short * 0.02, fontSize: sub.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            {sub.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
      </div>
      {/* The voice as a skyline standing on the bottom edge, edge to edge. */}
      {bands.slice(0, bars).map((level, i) => {
        const h = columnHeight(level, rise) * skyH;
        return <div key={i} style={{ position: "absolute", left: i * (colW + gap), bottom: 0, width: colW, height: h, background: color }} />;
      })}
    </AbsoluteFill>
  );
};

/**
 * An audiogram as a poster. The voice stands on the bottom edge as a skyline
 * of solid columns, edge to edge, and the title is set large on top of it,
 * wiped in from the left. With `holdSeconds` the skyline sinks into the floor.
 */
export const AudiogramScene: React.FC<AudiogramSceneProps> = ({
  src,
  title,
  subtitle,
  logoSrc,
  logoSize,
  accentColor = POSTER.red,
  backgroundColor = POSTER.paper,
  bars = 24,
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => (
  <PosterFrame background={backgroundColor} fontFamily={fontFamily} speed={speed} blur={[]}>
    <SkylineBody {...{ src, title, subtitle, logoSrc, logoSize, bars: Math.max(4, Math.round(bars)), holdSeconds, fontFamily, speed }} field={backgroundColor} accent={accentColor} />
  </PosterFrame>
);
