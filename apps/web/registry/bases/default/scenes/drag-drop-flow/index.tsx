import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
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

export type DragDropFlowProps = {
  /** File the cursor picks up and drops. */
  fileName?: string;
  /** Size shown once the upload completes. */
  fileSize?: string;
  /** Other rows in the source list, for context around the dragged file. */
  siblings?: string[];
  /** Heading on the source list. */
  sourceLabel?: string;
  /** Idle prompt in the drop zone. */
  label?: string;
  /** Second line under the prompt: formats, limits. */
  hint?: string;
  /** Prompt while the file is held over the zone. */
  activeLabel?: string;
  /** Prompt once the upload finishes. */
  doneLabel?: string;
  /** Colour the zone fills with as the upload runs. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before the list and the zone wipe off. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_SIBLINGS = ["b-roll-rooftop.mov", "interview-cam-b.mp4"];
/** Beat plan in seconds. */
const T = { rows: 0.1, cursorIn: 0.45, press: 1.0, drag: 1.1, dragFor: 0.8, drop: 1.95, upload: 2.05, uploadFor: 1.1, exitFor: 0.4 } as const;

/** How far the upload has got, 0 to 1. The zone fills to this level. */
export const uploadLevel = (t: number): number => enterProgress(t, T.upload, T.uploadFor, EASING_SETTLE);

/** Where the cursor is along its trip from the list to the zone, 0 to 1. */
export const dragProgress = (t: number): number => enterProgress(t, T.drag, T.dragFor, EASING_CUT_IN);

type BodyProps = Required<Omit<DragDropFlowProps, "backgroundColor" | "theme" | "holdSeconds" | "accentColor">> & { holdSeconds?: number; field: string; accent: string };

const DropBody: React.FC<BodyProps> = ({ fileName, fileSize, siblings, sourceLabel, label, hint, activeLabel, doneLabel, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.07;

  const list = portrait ? { x: pad, y: pad, w: W - pad * 2, h: H * 0.3 } : { x: pad, y: pad, w: (W - pad * 3) * 0.4, h: H - pad * 2 };
  const zone = portrait ? { x: pad, y: list.y + list.h + pad, w: W - pad * 2, h: H - list.h - pad * 3 } : { x: list.x + list.w + pad, y: pad, w: W - list.w - pad * 3, h: H - pad * 2 };
  const rows = [...siblings.slice(0, 1), fileName, ...siblings.slice(1)];
  const dragIndex = Math.min(1, siblings.length);
  const rowH = Math.min(short * 0.13, (list.h - short * 0.09) / Math.max(1, rows.length));
  // A shared cap, not a shared size: a long name takes two lines instead of shrinking the rest.
  const rowFits = rows.map((r) => fitBlock({ text: r, maxWidth: list.w - short * 0.05, maxHeight: rowH * 0.8, maxSize: Math.min(short * 0.06, rowH * 0.5), maxLines: 2, width: display }));
  const rowSize = rowFits[Math.min(1, siblings.length)]?.size ?? short * 0.05;
  const headSize = short * 0.048;
  const rowTop = (i: number) => list.y + headSize * 1.6 + i * rowH;

  const leave = (d: number) => leaveProgress(t, holdSeconds, d, T.exitFor);
  const press = enterProgress(t, T.press, 0.12, EASING_SETTLE);
  const drag = dragProgress(t);
  const dropped = enterProgress(t, T.drop, 0.25, EASING_SETTLE);
  const level = uploadLevel(t);
  const done = level >= 1;

  // The cursor arrives at the file, then carries it on an arc to the zone's middle.
  const grab = { x: list.x + list.w * 0.55, y: rowTop(dragIndex) + rowH / 2 };
  const target = { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 };
  const arrive = enterProgress(t, T.cursorIn, 0.5, EASING_SETTLE);
  const lift = Math.sin(Math.PI * drag) * short * 0.12;
  const cursor = {
    x: interpolate(drag, [0, 1], [grab.x, target.x]) + (1 - arrive) * W * 0.3,
    y: interpolate(drag, [0, 1], [grab.y, target.y]) - lift + (1 - arrive) * H * 0.2,
  };
  const over = drag > 0.75 && dropped < 1;
  const cursorOut = enterProgress(t, T.upload, 0.4, EASING_CUT_IN);

  const prompt = done ? doneLabel : level > 0 ? fileName : over ? activeLabel : label;
  const sub = done ? fileSize : level > 0 ? `${Math.round(level * 100)}%` : hint;
  const promptFit = fitBlock({ text: prompt, maxWidth: zone.w - short * 0.1, maxHeight: zone.h * 0.4, maxSize: short * 0.11, maxLines: 3, width: display });
  const subSize = Math.min(short * 0.055, (zone.w - short * 0.1) / Math.max(0.01, small(sub)));
  const tank = zone.h * level;
  const textOnTank = level > 0.5;
  const zoneText = textOnTank ? inkOn(accent) : ink;
  const stroke = Math.max(3, short * 0.007);
  const zoneIn = enterProgress(t, 0.05, 0.45, EASING_SETTLE) * (1 - leave(0));

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap" }}>
      <div style={{ position: "absolute", left: list.x, top: list.y, fontSize: headSize, fontWeight: 600, letterSpacing: "-0.02em", opacity: 1 - leave(0.1) }}>{sourceLabel}</div>
      {rows.map((row, i) => {
        const isDrag = i === dragIndex;
        const inAt = enterProgress(t, T.rows + i * 0.08, 0.4, EASING_SETTLE) * (1 - leave(0.1 + i * 0.04));
        const gone = isDrag && drag > 0;
        return (
          <div key={row + i} style={{ position: "absolute", left: list.x, top: rowTop(i), width: list.w, height: rowH, borderTop: `${stroke}px solid ${ink}`, display: "flex", alignItems: "center", fontSize: rowSize, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, clipPath: `inset(0 ${(1 - inAt) * 100}% 0 0)`, color: gone ? mixColor(ink, field, 0.75) : ink, background: isDrag && press > 0 && !gone ? mixColor(field, accent, 0.25 * press) : "transparent" }}>
            <span style={{ paddingLeft: short * 0.02, fontSize: Math.max(short * 0.04, rowFits[i].size), lineHeight: 1.02, overflow: "hidden" }}>
              {rowFits[i].lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: zone.x, top: zone.y, width: zone.w, height: zone.h, clipPath: `inset(0 ${(1 - zoneIn) * 100}% 0 0)` }}>
        <div style={{ position: "absolute", inset: 0, border: `${stroke}px ${over || level > 0 ? "solid" : "dashed"} ${ink}`, background: over ? mixColor(field, accent, 0.18) : "transparent" }} />
        {/* The upload fills the zone from the floor like a tank. */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: tank, background: accent }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: zoneText, textAlign: "center" }}>
          <div style={{ fontSize: promptFit.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
            {promptFit.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div style={{ marginTop: short * 0.02, fontSize: Math.max(short * 0.045, subSize), fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>{done ? `✓ ${sub}` : sub}</div>
        </div>
      </div>
      {drag > 0 && dropped < 1 ? (
        <div style={{ position: "absolute", left: cursor.x + short * 0.01, top: cursor.y + short * 0.03, padding: `${short * 0.012}px ${short * 0.02}px`, background: ink, color: field, fontSize: rowSize, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, rotate: `${-4 * Math.sin(Math.PI * drag)}deg`, scale: `${1 - dropped * 0.8}` }}>{fileName}</div>
      ) : null}
      <svg width={short * 0.06} height={short * 0.06} viewBox="0 0 24 24" style={{ position: "absolute", left: cursor.x, top: cursor.y + cursorOut * H * 0.2, opacity: arrive * (1 - cursorOut), scale: `${1 - press * 0.12 + dropped * 0.12}` }}>
        <path d="M3 2 L3 20 L8 15 L11.5 22 L14.5 20.6 L11 14 L18 14 Z" fill={ink} stroke={field} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * A file dragged from a list and dropped into a zone that fills like a tank.
 * The cursor picks up the file and carries it across on an arc; the zone
 * answers while it is held over it, and once it is dropped the upload fills
 * the zone with colour from the floor up until it reports done. With
 * `holdSeconds` the list and the zone wipe off.
 */
export const DragDropFlow: React.FC<DragDropFlowProps> = ({
  fileName = "launch-teaser.mp4",
  fileSize = "248 MB",
  siblings = DEFAULT_SIBLINGS,
  sourceLabel = "Exports",
  label = "Drop to upload",
  hint = "MP4, MOV or WebM up to 2 GB",
  activeLabel = "Let go",
  doneLabel = "Uploaded",
  accentColor = POSTER.teal,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[[T.drag + 0.2, T.drag + T.dragFor - 0.1]]}>
      <DropBody {...{ fileName, fileSize, siblings, sourceLabel, label, hint, activeLabel, doneLabel, holdSeconds, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};
