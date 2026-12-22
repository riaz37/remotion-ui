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

export type FileNode = {
  name: string;
  /** Present means folder, absent means file. An empty array is an empty folder. */
  children?: FileNode[];
};

export type FileTreeRevealProps = {
  nodes?: FileNode[];
  /** Heading over the tree: the repo or project name. */
  title?: string;
  /** Slash-joined path of the file a slab sweeps under at the end. Omit for none. */
  selectedPath?: string;
  /** Seconds between one row and the next. */
  rowStagger?: number;
  /** Seconds before the tree wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the selection slab. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_NODES: FileNode[] = [
  { name: "src", children: [{ name: "scenes", children: [{ name: "hook-card.tsx" }, { name: "lower-third.tsx" }] }, { name: "lib", children: [{ name: "motion-tokens.ts" }] }, { name: "index.ts" }] },
  { name: "public", children: [{ name: "logo.svg" }] },
  { name: "remotion.config.ts" },
  { name: "package.json" },
];
const ROWS_AT = 0.4;
const EXIT_FOR = 0.4;

export type FlatRow = { name: string; path: string; depth: number; isFolder: boolean; parent: number; lastChild: number };

/** The tree as rows in reading order, each pointing at its parent and its last descendant. */
export function flattenTree(nodes: FileNode[]): FlatRow[] {
  const rows: FlatRow[] = [];
  const walk = (list: FileNode[], depth: number, parent: number, prefix: string) => {
    for (const node of list) {
      const index = rows.length;
      const path = prefix ? `${prefix}/${node.name}` : node.name;
      rows.push({ name: node.name, path, depth, isFolder: Array.isArray(node.children), parent, lastChild: index });
      if (node.children) walk(node.children, depth + 1, index, path);
      rows[index] = { ...rows[index], lastChild: rows.length - 1 };
    }
  };
  walk(nodes, 0, -1, "");
  return rows;
}

type BodyProps = Required<Omit<FileTreeRevealProps, "backgroundColor" | "theme" | "holdSeconds" | "selectedPath" | "title">> &
  Pick<FileTreeRevealProps, "holdSeconds" | "selectedPath" | "title"> & { field: string };

const TreeBody: React.FC<BodyProps> = ({ nodes, title, selectedPath, rowStagger, holdSeconds, accentColor, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const pad = short * 0.08;
  const rows = flattenTree(nodes);
  const head = title ? fitBlock({ text: title, maxWidth: W - pad * 2, maxHeight: short * 0.14, maxSize: short * 0.1, maxLines: 1, width: display }) : undefined;
  const headH = head ? head.size * 1.1 + short * 0.04 : 0;
  const rowH = Math.min(short * 0.1, (H - pad * 2 - headH) / Math.max(1, rows.length));
  const indent = rowH * 0.9;
  // A shared cap; a long name only shrinks itself.
  const size = Math.min(rowH * 0.62, short * 0.07);
  const sizeOf = (r: FlatRow) => Math.max(short * 0.04, Math.min(size, (W - pad * 2 - r.depth * indent - rowH) / Math.max(0.01, display(r.isFolder ? `${r.name}/` : r.name))));
  const treeH = headH + rows.length * rowH;
  const top = (H - treeH) / 2;
  const rowsTop = top + headH;
  const stroke = Math.max(2, short * 0.005);
  const rowAt = (i: number) => ROWS_AT + i * rowStagger;
  const selected = rows.findIndex((r) => r.path === selectedPath);
  const sweep = selected >= 0 ? enterProgress(t, rowAt(rows.length - 1) + 0.4, 0.45, EASING_SETTLE) : 0;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const left = pad;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 0 0 ${leave * 100}%)`, scale: `${drift(frame, fps, 0.006)}` }}>
      {head ? (
        <div style={{ position: "absolute", left, top, fontSize: head.size, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, clipPath: `inset(0 ${(1 - enterProgress(t, 0.05, 0.45, EASING_SETTLE)) * 100}% 0 0)` }}>{head.lines[0]}</div>
      ) : null}
      {/* A guide line runs down from each folder as its children arrive. */}
      {rows.map((row, i) => {
        if (!row.isFolder || row.lastChild === i) return null;
        const grow = enterProgress(t, rowAt(i + 1), (row.lastChild - i) * rowStagger, EASING_SETTLE);
        const lastDirect = rows.reduce((found, r, j) => (r.parent === i ? j : found), i);
        const length = (lastDirect - i) * rowH - rowH * 0.5;
        return <div key={`g${i}`} style={{ position: "absolute", left: left + row.depth * indent + size * 0.35, top: rowsTop + (i + 1) * rowH - rowH * 0.2, width: stroke, height: Math.max(0, length) * grow, background: ink }} />;
      })}
      {rows.map((row, i) => {
        const inP = enterProgress(t, rowAt(i), 0.35, EASING_SETTLE);
        if (inP <= 0) return null;
        const x = left + row.depth * indent + (row.depth > 0 ? size * 0.35 + rowH * 0.3 : 0);
        const isSel = i === selected;
        const text = row.isFolder ? `${row.name}/` : row.name;
        const own = sizeOf(row);
        const w = display(text) * own;
        return (
          <div key={row.path} style={{ position: "absolute", left: x, top: rowsTop + i * rowH, height: rowH, display: "flex", alignItems: "center", clipPath: `inset(-10% ${(1 - inP) * 100}% -10% 0)`, translate: `${-(1 - inP) * indent}px 0` }}>
            {isSel ? <div style={{ position: "absolute", left: -size * 0.15, top: rowH * 0.12, height: rowH * 0.76, width: (w + size * 0.3) * sweep, background: accentColor }} /> : null}
            {row.depth > 0 ? <div style={{ position: "absolute", left: -rowH * 0.3, top: rowH / 2, width: rowH * 0.22, height: stroke, background: ink }} /> : null}
            <span style={{ position: "relative", fontSize: own, fontWeight: row.isFolder ? 800 : 600, letterSpacing: row.isFolder ? `${POSTER_TRACKING}em` : "-0.02em", color: isSel && sweep > 0.6 ? inkOn(accentColor) : ink }}>{text}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A project tree growing. Rows arrive in reading order, each sliding out of
 * its parent's indent while a guide line runs down from the folder; once the
 * tree is complete a slab sweeps under the selected file. With
 * `holdSeconds` the tree wipes off.
 */
export const FileTreeReveal: React.FC<FileTreeRevealProps> = ({
  nodes = DEFAULT_NODES,
  title = "northstar-studio",
  selectedPath = "src/scenes/lower-third.tsx",
  rowStagger = 0.18,
  holdSeconds,
  accentColor = POSTER.gold,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <TreeBody {...{ nodes, title, selectedPath, rowStagger, holdSeconds, accentColor, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
