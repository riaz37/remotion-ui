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
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type GraphCommit = {
  message: string;
  /** Short hash beside the message. */
  hash: string;
  /** Lane index. 0 is the trunk; 1 and up are branches to its right. */
  lane?: number;
  /** Index of the commit this one descends from. Defaults to the previous entry. */
  parent?: number;
  /** Second commit this one also descends from: draws the merge. */
  mergeFrom?: number;
  /** Tag or branch slab on the row. */
  ref?: string;
};

export type CommitGraphProps = {
  commits?: GraphCommit[];
  /** Small line above the graph. Omit to drop it. */
  windowTitle?: string;
  /** Second the first commit lands. */
  startAtSeconds?: number;
  /** Seconds between commits. The edge draws over the same gap. */
  stepSeconds?: number;
  /** Seconds before the graph wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the trunk. */
  accentColor?: string;
  /** Colours of the branch lanes. */
  laneColors?: string[];
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_COMMITS: GraphCommit[] = [
  { message: "Seed the registry manifest", hash: "9c41f0a" },
  { message: "Add render queue worker", hash: "3ab77e2" },
  { message: "Branch: retry backoff", hash: "d0e91c4", lane: 1, parent: 1 },
  { message: "Cap retries at five", hash: "51b2fa8", lane: 1 },
  { message: "Ship caption presets", hash: "7f30dd1", lane: 0, parent: 1 },
  { message: "Merge retry backoff", hash: "b8c4e05", lane: 0, parent: 4, mergeFrom: 3, ref: "main" },
];
const DEFAULT_LANE_COLORS = [POSTER.teal, POSTER.gold, POSTER.ink];
const EXIT_FOR = 0.4;

/** The commits each one descends from: its parent and, for a merge, the merged commit. */
export function edgesOf(commits: GraphCommit[]): { from: number; to: number; merge: boolean }[] {
  return commits.flatMap((c, i) => {
    const parent = c.parent ?? i - 1;
    const edges = parent >= 0 && parent < i ? [{ from: parent, to: i, merge: false }] : [];
    return c.mergeFrom !== undefined && c.mergeFrom >= 0 && c.mergeFrom < i ? [...edges, { from: c.mergeFrom, to: i, merge: true }] : edges;
  });
}

type BodyProps = Required<Omit<CommitGraphProps, "backgroundColor" | "theme" | "holdSeconds" | "windowTitle">> &
  Pick<CommitGraphProps, "holdSeconds" | "windowTitle"> & { field: string };

const GraphBody: React.FC<BodyProps> = ({ commits, windowTitle, startAtSeconds, stepSeconds, holdSeconds, accentColor, laneColors, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.08;
  const n = commits.length;
  const lanes = Math.max(1, ...commits.map((c) => (c.lane ?? 0) + 1));
  const headSize = short * 0.045;
  const headH = windowTitle ? headSize * 1.8 : 0;
  const rowH = Math.min(short * 0.14, (H - pad * 2 - headH) / Math.max(1, n));
  const laneW = Math.min(rowH * 0.8, short * 0.09);
  const graphW = lanes * laneW;
  const textX = pad + graphW + short * 0.03;
  const textW = W - textX - pad;
  const colorOf = (lane: number) => (lane === 0 ? accentColor : laneColors[(lane - 1) % Math.max(1, laneColors.length)] ?? accentColor);
  const hashSize = Math.max(short * 0.045, rowH * 0.3);
  const refSize = Math.max(short * 0.045, rowH * 0.36);
  const msgRoom = (c: GraphCommit) => textW - small(c.hash) * hashSize - short * 0.03 - (c.ref ? display(c.ref) * refSize + rowH * 0.24 + short * 0.03 : 0);
  const top = (H - headH - n * rowH) / 2 + headH;
  const node = (i: number) => ({ x: pad + (commits[i].lane ?? 0) * laneW + laneW / 2, y: top + i * rowH + rowH / 2 });
  const at = (i: number) => startAtSeconds + i * stepSeconds;
  const stroke = Math.max(4, laneW * 0.16);
  const box = laneW * 0.5;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 0 0 ${leave * 100}%)`, scale: `${drift(frame, fps, 0.006)}` }}>
      {windowTitle ? <div style={{ position: "absolute", left: pad, top: top - headH, fontSize: headSize, fontWeight: 600, letterSpacing: "-0.02em" }}>{windowTitle}</div> : null}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {edgesOf(commits).map(({ from, to, merge }) => {
          const a = node(from);
          const b = node(to);
          // The pen draws the edge over the step before the commit lands.
          const draw = enterProgress(t, at(to) - stepSeconds * 0.9, stepSeconds * 0.9, EASING_SETTLE);
          const mid = (a.y + b.y) / 2;
          const d = a.x === b.x ? `M ${a.x} ${a.y} L ${b.x} ${b.y}` : `M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`;
          const lane = merge ? commits[from].lane ?? 0 : Math.max(commits[from].lane ?? 0, commits[to].lane ?? 0);
          return <path key={`${from}-${to}`} d={d} fill="none" stroke={colorOf(lane)} strokeWidth={stroke} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />;
        })}
      </svg>
      {commits.map((c, i) => {
        const stamp = enterProgress(t, at(i), 0.3, EASING_SETTLE);
        if (stamp <= 0) return null;
        const p = node(i);
        const color = colorOf(c.lane ?? 0);
        const slide = enterProgress(t, at(i) + 0.05, 0.4, EASING_SETTLE);
        // A shared cap; a long message wraps or shrinks only itself.
        const fit = fitBlock({ text: c.message, maxWidth: msgRoom(c), maxHeight: rowH * 0.92, maxSize: Math.min(rowH * 0.48, short * 0.07), maxLines: 2, width: display });
        return (
          <div key={c.hash + i}>
            <div style={{ position: "absolute", left: p.x - box / 2, top: p.y - box / 2, width: box, height: box, background: color, scale: `${stamp * (1 + 0.3 * Math.sin(Math.PI * stamp))}` }} />
            <div style={{ position: "absolute", left: textX, top: p.y - rowH / 2, height: rowH, width: textW, display: "flex", alignItems: "center", gap: short * 0.03, clipPath: `inset(0 ${(1 - slide) * 100}% 0 0)`, translate: `${-(1 - slide) * short * 0.05}px 0` }}>
              <span style={{ fontSize: hashSize, fontWeight: 600, letterSpacing: "-0.02em", opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{c.hash}</span>
              <span style={{ fontSize: fit.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
                {fit.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </span>
              {c.ref ? <span style={{ padding: `${rowH * 0.04}px ${rowH * 0.12}px`, background: color, color: inkOn(color), fontSize: refSize, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{c.ref}</span> : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * History written as it happens. The pen draws each edge down from its parent
 * (a curve across lanes for a fork or a merge), the commit stamps onto its
 * lane as the pen arrives, and its message slides out beside it. With
 * `holdSeconds` the graph wipes off.
 */
export const CommitGraph: React.FC<CommitGraphProps> = ({
  commits = DEFAULT_COMMITS,
  windowTitle = "git log --graph --oneline",
  startAtSeconds = 0.34,
  stepSeconds = 0.36,
  holdSeconds,
  accentColor = POSTER.red,
  laneColors = DEFAULT_LANE_COLORS,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <GraphBody {...{ commits, windowTitle, startAtSeconds, stepSeconds, holdSeconds, accentColor, laneColors, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
