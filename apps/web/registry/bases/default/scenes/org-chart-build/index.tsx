import { useMemo } from "react";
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
import { EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type OrgNode = {
  name: string;
  /** Line under the name. */
  role?: string;
  /**
   * Index of this node's parent in the same array. Omit for the root. Parents
   * must appear before their children.
   */
  parent?: number;
  /** Block colour. Falls back to the level's colour. */
  color?: string;
};

export type OrgChartBuildProps = {
  nodes?: OrgNode[];
  /** Heading above the chart. Pass "" to drop it. */
  title?: string;
  /** Second the root lands. */
  startAtSeconds?: number;
  /** Seconds between levels. */
  levelStaggerSeconds?: number;
  /** Seconds between siblings inside a level. */
  siblingStaggerSeconds?: number;
  /** Seconds before the levels wipe away, deepest first. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the title. Defaults to ink or paper, whichever reads. */
  accentColor?: string;
  /** One colour per depth. Deeper levels reuse the last entry. */
  levelColors?: string[];
  backgroundColor?: string;
  /** Paper or ink page when `backgroundColor` is not set. */
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_NODES: OrgNode[] = [
  { name: "Ada Okonjo", role: "Founder" },
  { name: "Piotr Nowak", role: "Engineering", parent: 0 },
  { name: "Dai Nakamura", role: "Design", parent: 0 },
  { name: "Sam Rhodes", role: "Infrastructure", parent: 1 },
  { name: "Kit Alvarez", role: "Rendering", parent: 1 },
  { name: "Runa Sørensen", role: "Systems", parent: 2 },
  { name: "Lea Fontaine", role: "Motion", parent: 2 },
];

const DEFAULT_LEVEL_COLORS = [POSTER.ink, POSTER.red, POSTER.teal, POSTER.gold];

const DROP_FOR = 0.6;
const EXIT_FOR = 0.36;

export type TreeSlot = {
  depth: number;
  /** Left edge in leaf widths. */
  start: number;
  /** Width in leaf widths. */
  span: number;
  /** Position among the nodes of its depth, left to right. */
  order: number;
};

/**
 * Icicle layout: every leaf is one unit wide, and each parent spans exactly
 * its children. Nodes whose parent is missing or comes later become roots.
 */
export function layoutTree(nodes: OrgNode[]): { slots: TreeSlot[]; leaves: number; depth: number } {
  const parentOf = nodes.map((node, i) =>
    node.parent !== undefined && node.parent >= 0 && node.parent < i ? node.parent : -1,
  );
  const children = nodes.map((_, i) => parentOf.flatMap((p, child) => (p === i ? [child] : [])));
  const spans: number[] = new Array(nodes.length).fill(0);
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    spans[i] = children[i].length === 0 ? 1 : children[i].reduce((sum, c) => sum + spans[c], 0);
  }
  const depths: number[] = [];
  const starts: number[] = [];
  const place = (index: number, depth: number, start: number) => {
    depths[index] = depth;
    starts[index] = start;
    children[index].reduce((at, child) => {
      place(child, depth + 1, at);
      return at + spans[child];
    }, start);
  };
  const leaves = parentOf.reduce((at, p, i) => {
    if (p !== -1) return at;
    place(i, 0, at);
    return at + spans[i];
  }, 0);
  const slots = nodes.map((_, i) => ({ depth: depths[i], start: starts[i], span: spans[i], order: 0 }));
  const ordered = slots.map((slot, i) => ({ ...slot, order: slots.filter((s, j) => s.depth === slot.depth && (s.start < slot.start || (s.start === slot.start && j < i))).length }));
  return { slots: ordered, leaves, depth: nodes.length === 0 ? 0 : Math.max(...depths) + 1 };
}

type BodyProps = Required<
  Pick<
    OrgChartBuildProps,
    "nodes" | "title" | "startAtSeconds" | "levelStaggerSeconds" | "siblingStaggerSeconds" | "levelColors" | "fontFamily" | "speed"
  >
> & { field: string; titleColor: string; holdSeconds?: number };

const ChartBody: React.FC<BodyProps> = ({
  nodes,
  title,
  startAtSeconds,
  levelStaggerSeconds,
  siblingStaggerSeconds,
  levelColors,
  field,
  titleColor,
  holdSeconds,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const pad = short * 0.055;
  const gutter = Math.max(2, short * 0.008);
  const { slots, leaves, depth } = useMemo(() => layoutTree(nodes), [nodes]);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);

  const titleFit = title
    ? fitBlock({ text: title, maxWidth: W - pad * 2, maxHeight: H * 0.16, maxSize: short * 0.1, width: display })
    : { lines: [], size: 0 };
  const titleH = title ? titleFit.lines.length * titleFit.size * 1.02 + pad * 0.6 : 0;
  const top = pad + titleH;
  const rowH = (H - top - pad) / Math.max(1, depth);
  const unit = (W - pad * 2 + gutter) / Math.max(1, leaves);
  const titleIn = enterProgress(t, 0, 0.5, EASING_SETTLE);
  const titleOut = leaveProgress(t, holdSeconds, Math.max(0, depth) * 0.08, EXIT_FOR);
  const grow = 1 + t * 0.006;

  return (
    <AbsoluteFill style={{ background: field, fontFamily, overflow: "hidden", whiteSpace: "nowrap", scale: grow }}>
      {title ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: pad,
            color: titleColor,
            fontSize: titleFit.size,
            fontWeight: 800,
            lineHeight: 1.02,
            letterSpacing: `${POSTER_TRACKING}em`,
            clipPath: `inset(-10% ${Math.max(1 - titleIn, titleOut) * 100}% -20% 0)`,
          }}
        >
          {titleFit.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
      {slots
        .map((slot, i) => ({ slot, node: nodes[i], i }))
        .sort((a, b) => b.slot.depth - a.slot.depth)
        .map(({ slot, node, i }) => {
          const color = node.color ?? levelColors[Math.min(slot.depth, levelColors.length - 1)] ?? POSTER.ink;
          const ink = inkOn(color);
          const x = pad + slot.start * unit;
          const w = slot.span * unit - gutter;
          const h = rowH - gutter;
          const y = top + slot.depth * rowH;
          const at = startAtSeconds + slot.depth * levelStaggerSeconds + slot.order * siblingStaggerSeconds;
          // The root wipes in from the left; every other block drops out from
          // behind its parent, so the frame splits one level at a time.
          const land = enterProgress(t, at, slot.depth === 0 ? 0.45 : DROP_FOR, slot.depth === 0 ? EASING_CUT_IN : EASING_SETTLE);
          const wipe = slot.depth === 0 ? land : 1;
          const fall = slot.depth === 0 ? 0 : (1 - land) * rowH;
          const leave = leaveProgress(t, holdSeconds, (depth - 1 - slot.depth) * 0.08 + slot.order * 0.03, EXIT_FOR);
          const inner = w - pad * 0.8;
          const cap = short * (slot.depth === 0 ? 0.1 : 0.075);
          const name = fitBlock({ text: node.name, maxWidth: inner, maxHeight: h * 0.5, maxSize: cap, maxLines: 2, width: display });
          const roleSize = node.role ? Math.min(name.size * 0.6, short * 0.05, inner / Math.max(0.01, label(node.role))) : 0;
          const showRole = node.role !== undefined && roleSize >= short * 0.03;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y - fall,
                width: w,
                height: h,
                background: color,
                color: ink,
                boxSizing: "border-box",
                padding: pad * 0.4,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                opacity: land > 0 ? 1 : 0,
                clipPath: `inset(0 ${Math.max(1 - wipe, leave) * 100}% 0 0)`,
                // Hidden under its parent until it falls clear.
                zIndex: depth - slot.depth,
              }}
            >
              <div style={{ fontSize: name.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
                {name.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              {showRole ? (
                <div style={{ fontSize: roleSize, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" }}>{node.role}</div>
              ) : null}
            </div>
          );
        })}
    </AbsoluteFill>
  );
};

/**
 * The chart is the frame. The root wipes in across the top, then each level
 * drops out from under the one above it, every block as wide as the team
 * under it, until the frame is split down to the last person. On the way out
 * the levels wipe away, deepest first.
 */
export const OrgChartBuild: React.FC<OrgChartBuildProps> = ({
  nodes = DEFAULT_NODES,
  title = "How the team is wired",
  startAtSeconds = 0.34,
  levelStaggerSeconds = 0.62,
  siblingStaggerSeconds = 0.12,
  levelColors = DEFAULT_LEVEL_COLORS,
  backgroundColor,
  accentColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
  holdSeconds,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const levels = theme === "dark" && levelColors === DEFAULT_LEVEL_COLORS ? [POSTER.paper, ...levelColors.slice(1)] : levelColors;
  const drops = Array.from({ length: layoutTree(nodes).depth }, (_, d) => {
    const at = (startAtSeconds + d * levelStaggerSeconds) * 1;
    return [at, at + 0.35] as const;
  });
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={drops}>
      <ChartBody
        {...{ nodes, title, startAtSeconds, levelStaggerSeconds, siblingStaggerSeconds, field, holdSeconds, fontFamily, speed }}
        levelColors={levels.length > 0 ? levels : DEFAULT_LEVEL_COLORS}
        titleColor={accentColor ?? inkOn(field)}
      />
    </PosterFrame>
  );
};
