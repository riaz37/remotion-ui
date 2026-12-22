import { loadFont } from "@remotion/google-fonts/JetBrainsMono";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CODE_THEMES, CodeLine, fitMono, lineLength, tokenizeCode, wrapTokens } from "@/remotion/lib/code-syntax";
import {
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

const mono = loadFont("normal", { weights: ["500"], subsets: ["latin"] });

export type CodeDiffWipeProps = {
  /** Source before the patch. */
  before?: string;
  /** Source after the patch. */
  after?: string;
  /** Filename over the listing. */
  title?: string;
  /** Seconds the patch front takes to travel the file. */
  wipeSeconds?: number;
  /** Colour of the patch front. */
  accentColor?: string;
  /** Colour of added lines. */
  addColor?: string;
  /** Colour of removed lines. */
  removeColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before the listing wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Display face for the filename and tally. Code is set in JetBrains Mono. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_BEFORE = `export function render(scene) {
  const frames = scene.frames;
  return frames.map(draw);
}`;

const DEFAULT_AFTER = `export function render(scene, options) {
  const frames = scene.frames;
  const scale = options.scale ?? 1;
  return frames.map((frame) => draw(frame, scale));
}`;

type DiffKind = "context" | "remove" | "add";

export type DiffRow = {
  kind: DiffKind;
  text: string;
};

/**
 * Line-level LCS diff. Snippets in a video are a handful of lines, so the
 * quadratic table is free and the result is the one a reader expects.
 */
export function diffLines(before: string[], after: string[]): DiffRow[] {
  const table: number[][] = Array.from({ length: before.length + 1 }, () =>
    new Array(after.length + 1).fill(0),
  );

  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      table[i][j] =
        before[i] === after[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;

  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      rows.push({ kind: "context", text: before[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      rows.push({ kind: "remove", text: before[i] });
      i += 1;
    } else {
      rows.push({ kind: "add", text: after[j] });
      j += 1;
    }
  }

  while (i < before.length) {
    rows.push({ kind: "remove", text: before[i] });
    i += 1;
  }
  while (j < after.length) {
    rows.push({ kind: "add", text: after[j] });
    j += 1;
  }

  return rows;
}

const WIPE_AT = 0.6;
const ROW_FOR = 0.35;
const EXIT_FOR = 0.4;

/** Second the patch front reaches row `index` of `count`. */
export const rowAt = (index: number, count: number, wipeSeconds: number): number =>
  WIPE_AT + (count <= 1 ? 0 : (index / count) * wipeSeconds);

type BodyProps = Required<Omit<CodeDiffWipeProps, "backgroundColor" | "holdSeconds" | "theme">> & Pick<CodeDiffWipeProps, "holdSeconds"> & { field: string };

const DiffBody: React.FC<BodyProps> = ({ before, after, title, wipeSeconds, accentColor, addColor, removeColor, holdSeconds, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const palette = CODE_THEMES[ink === POSTER.paper ? "dark" : "light"];
  const clean = (s: string) => s.replace(/\s+$/, "").replace(/^\n+/, "").split("\n");
  const rows = diffLines(clean(before), clean(after));
  const tokens = tokenizeCode(rows.map((r) => r.text));
  const pad = short * 0.07;
  const headSize = short * 0.06;
  const headH = headSize * 1.2 + short * 0.04;
  // Long lines wrap instead of shrinking the listing.
  const { size, cols } = fitMono({ lengths: tokens.map((line) => lineLength(line) + 2), width: W - pad * 2, height: H - pad * 2 - headH, maxSize: short * 0.06, minSize: short * 0.03, lineHeight: 1.5 });
  const wrapped = tokens.map((line) => wrapTokens(line, Math.max(8, cols - 2)));
  const lineH = size * 1.5;
  const progress = (i: number) => enterProgress(t, rowAt(i, rows.length, wipeSeconds), ROW_FOR, EASING_SETTLE);
  // Removed lines collapse after the front passes; added lines open under it.
  const heightOf = (i: number) => (rows[i].kind === "remove" ? 1 - enterProgress(t, rowAt(i, rows.length, wipeSeconds) + ROW_FOR, ROW_FOR, EASING_SETTLE) : rows[i].kind === "add" ? progress(i) : 1);
  const heights = rows.map((_, i) => heightOf(i) * lineH * wrapped[i].length);
  const blockH = heights.reduce((a, b) => a + b, 0);
  const span = (kind: DiffKind) => rows.reduce((sum, r, i) => (r.kind === kind ? sum : sum + wrapped[i].length), 0);
  const fullH = Math.max(span("add"), span("remove")) * lineH;
  const top = Math.max(pad + headH, (H - fullH) / 2 + headH / 2);
  const front = enterProgress(t, WIPE_AT, wipeSeconds + ROW_FOR, EASING_SETTLE);
  const frontOn = t > WIPE_AT - 0.1 && front < 1;
  const passed = (kind: DiffKind) => rows.filter((r, i) => r.kind === kind && progress(i) > 0.5).length;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.02, 0.4, EASING_SETTLE);
  let y = top;

  return (
    <AbsoluteFill style={{ color: ink, clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      <div style={{ position: "absolute", left: pad, right: pad, top: top - headH, display: "flex", justifyContent: "space-between", fontFamily, whiteSpace: "nowrap", fontSize: headSize, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>
        <span style={{ overflow: "hidden", maxWidth: W - pad * 2 - textEm("+00 −00", fontFamily) * headSize - short * 0.04 }}>{title}</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          <span style={{ color: mixColor(addColor, ink, 0.25) }}>+{passed("add")}</span> <span style={{ color: mixColor(removeColor, ink, 0.15) }}>−{passed("remove")}</span>
        </span>
      </div>
      <div style={{ position: "absolute", left: pad, top, width: W - pad * 2, fontFamily: mono.fontFamily, fontSize: size, lineHeight: `${lineH}px`, fontWeight: 500, whiteSpace: "pre", scale: `${drift(frame, fps, 0.004)}`, transformOrigin: "0% 0%" }}>
        {rows.map((row, i) => {
          const h = heights[i];
          const p = progress(i);
          const tint = row.kind === "add" ? addColor : row.kind === "remove" ? removeColor : undefined;
          const typed = row.kind === "add" ? Math.floor(lineLength(tokens[i]) * p) : undefined;
          return (
            <div key={i} style={{ position: "relative", height: h, overflow: "hidden" }}>
              {tint ? <div style={{ position: "absolute", left: -size * 0.4, top: 0, height: lineH * wrapped[i].length, width: `calc(${p * 100}% + ${size * 0.4}px)`, background: mixColor(field, tint, 0.4) }} /> : null}
              {wrapped[i].map((part, r) => {
                const before = wrapped[i].slice(0, r).reduce((sum, w) => sum + lineLength(w), 0);
                const reveal = typed === undefined ? undefined : Math.max(0, Math.min(lineLength(part), typed - before));
                return (
                  <div key={r} style={{ position: "relative", height: lineH }}>
                    <span style={{ color: tint && p > 0.3 ? mixColor(tint, ink, 0.3) : palette.faint }}>{r > 0 ? "  " : row.kind === "add" ? "+ " : row.kind === "remove" ? "− " : "  "}</span>
                    <span style={{ textDecoration: row.kind === "remove" && p > 0.5 ? `line-through ${Math.max(2, size * 0.08)}px` : undefined }}>
                      <CodeLine tokens={part} theme={palette} reveal={reveal} />
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {frontOn ? (
        // The front rides down the listing as the rows it has passed change under it.
        (() => {
          const reached = rows.reduce((acc, _, i) => (t >= rowAt(i, rows.length, wipeSeconds) ? i : acc), 0);
          for (let i = 0; i <= reached; i++) y += heights[i];
          return <div style={{ position: "absolute", left: 0, width: W, top: Math.min(top + blockH, y) - Math.max(3, short * 0.006), height: Math.max(6, short * 0.012), background: accentColor }} />;
        })()
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * A patch landing on a file set large. A front of colour travels down the
 * listing: lines it removes go red, strike through and collapse; lines it adds
 * open beneath it, go green and write themselves in; and the tally by the
 * filename counts the change as it goes. With `holdSeconds` it wipes off.
 */
export const CodeDiffWipe: React.FC<CodeDiffWipeProps> = ({
  before = DEFAULT_BEFORE,
  after = DEFAULT_AFTER,
  title = "render.ts",
  wipeSeconds = 1.7,
  accentColor = POSTER.gold,
  addColor = POSTER.teal,
  removeColor = POSTER.red,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <DiffBody {...{ before, after, title, wipeSeconds, accentColor, addColor, removeColor, holdSeconds, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
