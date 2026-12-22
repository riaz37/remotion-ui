import { loadFont } from "@remotion/google-fonts/JetBrainsMono";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CODE_THEMES, CodeLine, fitMono, lineLength, MONO_ADVANCE, tokenizeCode, wrapTokens } from "@/remotion/lib/code-syntax";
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

const mono = loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });

const DEFAULT_CODE = `import { CodeReveal } from "@/remotion/scenes/code-reveal";

export const Explainer = () => (
  <CodeReveal
    title="pipeline.ts"
    highlightedLines={[4, 5]}
  />
);`;

export type CodeRevealProps = {
  /** Source shown. Surrounding blank lines are trimmed. */
  code?: string;
  /** 1-based line numbers a band sweeps under once the listing is written. */
  highlightedLines?: number[];
  /** Filename over the listing. */
  title?: string;
  /** Language slab on the right of the filename. */
  language?: string;
  /** First line number in the gutter, for an excerpt. */
  startLine?: number;
  /** Hides the gutter when false. */
  showLineNumbers?: boolean;
  /** Characters written per second. */
  charsPerSecond?: number;
  /** Colour of the highlight bands, the caret and the language slab. */
  accentColor?: string;
  backgroundColor?: string;
  /** Paper or ink page, and the matching syntax colours. */
  theme?: "dark" | "light";
  /** Seconds before the listing wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Display face for the filename. Code is always set in JetBrains Mono. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const WRITE_AT = 0.35;

/** True when paper reads better than ink on `color`. */
export const backgroundIsDark = (color: string): boolean => inkOn(color) === POSTER.paper;
const EXIT_FOR = 0.4;

/** Characters of the whole listing written by second `t`, and the second it finishes. */
export function writeHead(t: number, total: number, charsPerSecond: number): { chars: number; doneAt: number } {
  const rate = Math.max(1, charsPerSecond);
  return { chars: Math.max(0, Math.min(total, Math.floor((t - WRITE_AT) * rate))), doneAt: WRITE_AT + total / rate };
}

type BodyProps = Required<Omit<CodeRevealProps, "backgroundColor" | "holdSeconds" | "title" | "language" | "theme">> &
  Pick<CodeRevealProps, "holdSeconds" | "title" | "language"> & { field: string };

const RevealBody: React.FC<BodyProps> = ({ code, highlightedLines, title, language, startLine, showLineNumbers, charsPerSecond, accentColor, holdSeconds, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  // Syntax colours follow the page actually behind them, whatever `theme` says.
  const palette = CODE_THEMES[backgroundIsDark(field) ? "dark" : "light"];
  const lines = code.replace(/^\s*\n|\n\s*$/g, "").split("\n");
  const tokens = tokenizeCode(lines);
  const lengths = tokens.map(lineLength);
  const pad = short * 0.07;

  const headSize = short * 0.06;
  const headH = title || language ? headSize * 1.2 + short * 0.04 : 0;
  const lastNumber = startLine + lines.length - 1;
  const gutterChars = showLineNumbers ? String(lastNumber).length + 2 : 0;
  // As large as the box allows; a long line wraps instead of shrinking the rest.
  const { size, cols } = fitMono({ lengths: lengths.map((n) => n + gutterChars), width: W - pad * 2, height: H - pad * 2 - headH, maxSize: short * 0.065, minSize: short * 0.03 });
  const lineH = size * 1.45;
  const wrapped = tokens.map((line) => wrapTokens(line, Math.max(8, cols - gutterChars)));
  const blockH = wrapped.reduce((sum, rows) => sum + Math.max(1, rows.length), 0) * lineH;
  const top = Math.max(pad + headH, (H - blockH) / 2 + headH / 2);

  const total = lengths.reduce((a, b) => a + b, 0);
  const { chars, doneAt } = writeHead(t, total, charsPerSecond);
  const focus = enterProgress(t, doneAt + 0.25, 0.5, EASING_SETTLE);
  const lit = [...new Set(highlightedLines)].sort((a, b) => a - b);
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.02, 0.4, EASING_SETTLE);
  const caretOn = chars < total || Math.floor(t * 2.4) % 2 === 0;
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  const writingLine = starts.reduce((found, s, i) => (chars >= s ? i : found), 0);

  return (
    <AbsoluteFill style={{ color: ink, clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      {title || language ? (
        <div style={{ position: "absolute", left: pad, right: pad, top: top - headH, height: headH, display: "flex", alignItems: "flex-start", justifyContent: "space-between", fontFamily, whiteSpace: "nowrap" }}>
          <span style={{ fontSize: Math.min(headSize, (W - pad * 2 - (language ? textEm(language, fontFamily) * headSize * 0.7 + short * 0.08 : 0)) / Math.max(0.01, textEm(title ?? "", fontFamily))), fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{title}</span>
          {language ? <span style={{ padding: `${short * 0.006}px ${short * 0.018}px`, background: accentColor, color: inkOn(accentColor), fontSize: Math.max(short * 0.045, headSize * 0.7), fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{language}</span> : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: pad, top, fontFamily: mono.fontFamily, fontSize: size, lineHeight: `${lineH}px`, fontWeight: 500, scale: `${drift(frame, fps, 0.005)}`, transformOrigin: "0% 0%" }}>
        {wrapped.map((rows, i) => {
          const number = startLine + i;
          const order = lit.indexOf(number);
          // Bands sweep under the lines that matter, one after another; the rest recede.
          const sweep = order >= 0 ? Math.max(0, Math.min(1, focus * (lit.length * 0.6 + 0.4) - order * 0.6)) : 0;
          const muted = lit.length > 0 && order < 0 && focus > 0.5;
          let offset = starts[i];
          return (
            <div key={i} style={{ position: "relative", whiteSpace: "pre" }}>
              {order >= 0 ? <div style={{ position: "absolute", left: -size * 0.4, top: 0, height: lineH * rows.length, width: (W - pad * 2 + size * 0.4) * sweep, background: mixColor(field, accentColor, 0.45) }} /> : null}
              {rows.map((row, r) => {
                const rowStart = offset;
                offset += lineLength(row);
                const reveal = Math.max(0, Math.min(lineLength(row), chars - rowStart));
                const gutter = showLineNumbers ? (r === 0 ? `${String(number).padStart(gutterChars - 2, " ")}  ` : " ".repeat(gutterChars)) : "";
                const caretHere = i === writingLine && caretOn && chars >= rowStart && (chars < rowStart + lineLength(row) || r === rows.length - 1);
                return (
                  <div key={r} style={{ position: "relative", height: lineH }}>
                    <span style={{ position: "relative" }}>
                      {gutter ? <span style={{ color: palette.faint }}>{gutter}</span> : null}
                      <CodeLine tokens={row} theme={palette} reveal={reveal} muted={muted} />
                    </span>
                    {caretHere ? <div style={{ position: "absolute", top: lineH * 0.12, left: (gutter.length + reveal) * size * MONO_ADVANCE, width: size * MONO_ADVANCE, height: lineH * 0.76, background: accentColor }} /> : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * A listing written large across the frame. The write head runs through the
 * file with the caret on its tip; once it is complete, a band sweeps under
 * each highlighted line and the rest of the listing recedes. With
 * `holdSeconds` the listing wipes off.
 */
export const CodeReveal: React.FC<CodeRevealProps> = ({
  code = DEFAULT_CODE,
  highlightedLines = [],
  title = "explainer.tsx",
  language = "tsx",
  startLine = 1,
  showLineNumbers = true,
  charsPerSecond = 60,
  accentColor = POSTER.gold,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <RevealBody {...{ code, highlightedLines, title, language, startLine, showLineNumbers, charsPerSecond, accentColor, holdSeconds, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
