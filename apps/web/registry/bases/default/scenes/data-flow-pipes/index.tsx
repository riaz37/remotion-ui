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
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type PipeStage = {
  /** Stage name, e.g. "Transcode". */
  label: string;
  /** Second line: the queue, the worker, the region. */
  detail?: string;
};

export type DataFlowPipesProps = {
  /** Stages the payload passes through, in order. Two to five read best. */
  stages?: PipeStage[];
  /** Unit counted at each stage, shown with the tally. */
  unit?: string;
  /** How many payloads are pushed through the pipeline. */
  packets?: number;
  /** Seconds before the stages wipe off one after another. Omit to hold. */
  holdSeconds?: number;
  backgroundColor?: string;
  /** Colour a stage flashes when a payload lands on it, and of the payloads. */
  accentColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_STAGES: PipeStage[] = [
  { label: "Ingest", detail: "s3://raw-takes" },
  { label: "Transcode", detail: "h264 · 4 workers" },
  { label: "Caption", detail: "whisper-large" },
  { label: "Deliver", detail: "edge cache" },
];

/** Beat plan in seconds. */
const T = { stages: 0.05, stageStagger: 0.1, pipes: 0.45, pipeFor: 0.35, firstPacket: 1.0, emit: 0.26, hop: 0.5, flash: 0.32, exitFor: 0.4 } as const;

/** Second payload `p` lands on stage `s` (stage 0 is where it starts). */
export const landsAt = (p: number, s: number): number => T.firstPacket + p * T.emit + s * T.hop;

/** How many payloads stage `s` has handled by second `t`. */
export function tally(t: number, s: number, packets: number): number {
  return Array.from({ length: packets }, (_, p) => p).filter((p) => t >= landsAt(p, s)).length;
}

/** Where payload `p` is: in the pipe after stage `hop`, `progress` along it. Null when not in a pipe. */
export function packetAt(t: number, p: number, stages: number): { hop: number; progress: number } | null {
  const since = t - landsAt(p, 0);
  if (since < 0 || since >= (stages - 1) * T.hop) return null;
  const hop = Math.floor(since / T.hop);
  return { hop, progress: (since - hop * T.hop) / T.hop };
}

type BodyProps = Required<Pick<DataFlowPipesProps, "stages" | "unit" | "packets" | "fontFamily" | "speed">> &
  Pick<DataFlowPipesProps, "holdSeconds"> & { field: string; accent: string };

const PipesBody: React.FC<BodyProps> = ({ stages, unit, packets, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const n = Math.max(1, stages.length);
  const pad = short * 0.07;
  const display = (s: string) => textEm(s, fontFamily);
  const label = (s: string) => textEm(s, fontFamily, 600, -0.02);

  // Slabs along the long edge, pipes between them half a slab long.
  const along = (portrait ? H : W) - pad * 2;
  const slab = along / (n + (n - 1) * 0.3);
  const pipe = slab * 0.3;
  const across = Math.min((portrait ? W : H) - pad * 2, portrait ? W - pad * 2 : slab * 1.3);
  const box = portrait ? { w: across, h: slab } : { w: slab, h: across };
  const inner = short * 0.025;
  // One shared size for every stage name, so a long one does not shrink its siblings unevenly.
  // A shared cap, not a shared size: a long name takes more lines instead of shrinking the rest.
  const nameSize = short * 0.075;
  const detailSize = Math.max(short * 0.045, Math.min(short * 0.05, ...stages.map((s) => (s.detail ? (box.w - inner * 2) / Math.max(0.01, label(s.detail)) : Infinity))));
  const pos = (i: number) => {
    const offset = pad + i * (slab + pipe);
    return portrait ? { x: (W - box.w) / 2, y: offset } : { x: offset, y: (H - box.h) / 2 };
  };
  const stroke = Math.max(4, short * 0.014);
  const packet = short * 0.035;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", scale: `${drift(frame, fps, 0.006)}` }}>
      {stages.slice(0, -1).map((_, i) => {
        const draw = enterProgress(t, T.pipes + i * 0.1, T.pipeFor, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, i * 0.06, T.exitFor));
        const a = pos(i);
        const style = portrait
          ? { left: W / 2 - stroke / 2, top: a.y + box.h, width: stroke, height: pipe * draw }
          : { left: a.x + box.w, top: H / 2 - stroke / 2, width: pipe * draw, height: stroke };
        return <div key={`p${i}`} style={{ position: "absolute", background: ink, ...style }} />;
      })}
      {Array.from({ length: packets }, (_, p) => {
        const at = packetAt(t, p, n);
        if (!at) return null;
        const a = pos(at.hop);
        // Payloads run the length of the pipe, from one slab's edge to the next.
        const run = (portrait ? a.y + box.h : a.x + box.w) + at.progress * pipe;
        return (
          <div key={`k${p}`} style={{ position: "absolute", width: packet, height: packet, background: accent, left: portrait ? W / 2 - packet / 2 : run - packet * at.progress, top: portrait ? run - packet * at.progress : H / 2 - packet / 2 }} />
        );
      })}
      {stages.map((stage, i) => {
        const a = pos(i);
        const enter = enterProgress(t, T.stages + i * T.stageStagger, 0.45, EASING_SETTLE);
        const exit = leaveProgress(t, holdSeconds, 0.1 + i * 0.06, T.exitFor);
        const count = tally(t, i, packets);
        const lastLand = count > 0 ? landsAt(count - 1, i) : -1;
        const flash = count > 0 ? 1 - enterProgress(t, lastLand, T.flash, EASING_SETTLE) : 0;
        const done = i === n - 1 && count === packets;
        const ground = done ? accent : mixColor(ink, accent, flash);
        const text = inkOn(ground);
        const lines = fitBlock({ text: stage.label, maxWidth: box.w - inner * 2, maxHeight: box.h * 0.5, maxSize: nameSize, maxLines: 3, width: display });
        return (
          <div key={i} style={{ position: "absolute", left: a.x, top: a.y, width: box.w, height: box.h, background: ground, color: text, padding: inner, boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between", clipPath: `inset(0 ${(1 - enter) * 100}% 0 ${exit * 100}%)`, scale: `${1 + flash * 0.04}` }}>
            <div>
              <div style={{ fontSize: lines.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
                {lines.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              {stage.detail && box.h > lines.lines.length * lines.size * 1.02 + detailSize * 1.3 + nameSize * 0.9 + inner * 2.5 ? <div style={{ marginTop: inner * 0.3, fontSize: detailSize, fontWeight: 600, letterSpacing: "-0.02em", opacity: 0.8 }}>{stage.detail}</div> : null}
            </div>
            <div style={{ fontSize: Math.max(short * 0.045, nameSize * 0.8), fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, fontVariantNumeric: "tabular-nums" }}>
              {count}
              <span style={{ fontWeight: 600, fontSize: "0.7em", marginLeft: "0.3em", letterSpacing: "-0.02em" }}>{done ? `${unit} ✓` : unit}</span>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A pipeline running as a relay. The stages wipe in as slabs and the pipes
 * draw between them; payloads then travel hop by hop, and each stage flashes
 * the accent and ticks its tally as one lands, until the last stage has them
 * all and stays lit. With `holdSeconds` the stages wipe off one after another.
 */
export const DataFlowPipes: React.FC<DataFlowPipesProps> = ({
  stages = DEFAULT_STAGES,
  unit = "clips",
  packets = 9,
  holdSeconds,
  backgroundColor,
  accentColor = POSTER.teal,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <PipesBody {...{ stages, unit, packets: Math.max(0, Math.round(packets)), holdSeconds, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};
