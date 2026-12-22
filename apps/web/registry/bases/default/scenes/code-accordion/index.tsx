import { loadFont } from "@remotion/google-fonts/JetBrainsMono";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CODE_THEMES, CodeLine, fitMono, lineLength, tokenizeCode, wrapTokens } from "@/remotion/lib/code-syntax";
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

const mono = loadFont("normal", { weights: ["500"], subsets: ["latin"] });

export type AccordionSection = {
  /** Step label on the row. */
  title: string;
  /** Code written while the step is open. */
  code: string;
  /** Right-aligned hint, e.g. a filename. */
  meta?: string;
};

export type CodeAccordionProps = {
  /** Steps played in order. */
  sections?: AccordionSection[];
  /** Plays a single step instead of walking the list: it opens and stays open. */
  activeIndex?: number;
  /** Heading above the steps. */
  title?: string;
  /** Seconds an opened step stays open after its code is written. */
  stepSeconds?: number;
  /** Characters written per second. */
  charsPerSecond?: number;
  /** Seconds before the steps wipe off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the open step's row. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Display face for the heading and rows. Code is set in JetBrains Mono. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_SECTIONS: AccordionSection[] = [
  { title: "Install the scene", code: "npx remotion-ui add code-accordion", meta: "terminal" },
  { title: "Import it", code: 'import { CodeAccordion } from "@/remotion/scenes/code-accordion";', meta: "Root.tsx" },
  { title: "Render the steps", code: "<CodeAccordion sections={sections} />", meta: "Root.tsx" },
];
const FIRST_AT = 0.45;
const OPEN_FOR = 0.4;
const EXIT_FOR = 0.4;

/** When each step opens, and when it starts to close (Infinity for the last). */
export function stepWindows(sections: AccordionSection[], stepSeconds: number, charsPerSecond: number, only?: number): { open: number; close: number }[] {
  let at = FIRST_AT;
  return sections.map((s, i) => {
    if (only !== undefined) return i === only ? { open: FIRST_AT, close: Infinity } : { open: Infinity, close: Infinity };
    const open = at;
    const close = i === sections.length - 1 ? Infinity : open + OPEN_FOR + s.code.length / Math.max(1, charsPerSecond) + stepSeconds;
    at = close;
    return { open, close };
  });
}

type BodyProps = Required<Omit<CodeAccordionProps, "backgroundColor" | "holdSeconds" | "activeIndex" | "theme">> &
  Pick<CodeAccordionProps, "holdSeconds" | "activeIndex"> & { field: string };

const AccordionBody: React.FC<BodyProps> = ({ sections, activeIndex, title, stepSeconds, charsPerSecond, holdSeconds, accentColor, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const palette = CODE_THEMES[ink === POSTER.paper ? "dark" : "light"];
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.07;
  const colW = W - pad * 2;
  const only = activeIndex === undefined ? undefined : Math.min(Math.max(0, activeIndex), Math.max(0, sections.length - 1));
  const windows = stepWindows(sections, stepSeconds, charsPerSecond, only);

  const head = title ? fitBlock({ text: title, maxWidth: colW, maxHeight: short * 0.2, maxSize: short * 0.1, maxLines: 2, width: display }) : undefined;
  const headH = head ? head.lines.length * head.size * 1.02 + short * 0.05 : 0;
  // Code is sized once for every step, from the longest line in any of them.
  const codeLines = sections.map((s) => s.code.split("\n"));
  const tokens = codeLines.map((lines) => tokenizeCode(lines));
  const rowH = short * 0.12;
  const codeRoom = H - pad * 2 - headH - sections.length * rowH;
  // One size for every step, fitted to the tallest; long lines wrap.
  const fitsOf = tokens.map((lines) => fitMono({ lengths: lines.map(lineLength), width: colW - short * 0.08, height: codeRoom * 0.85, maxSize: short * 0.05, minSize: short * 0.032, lineHeight: 1.5 }));
  const codeSize = Math.min(...fitsOf.map((f) => f.size));
  const cols = Math.floor((colW - short * 0.08) / (codeSize * 0.6));
  const wrapped = tokens.map((lines) => lines.flatMap((line) => wrapTokens(line, cols)));
  const codeH = (n: number) => n * codeSize * 1.5 + short * 0.05;
  const rowTitle = Math.min(short * 0.065, rowH * 0.55);
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  const opened = sections.map((_, i) => {
    const { open, close } = windows[i];
    if (!Number.isFinite(open)) return 0;
    return enterProgress(t, open, OPEN_FOR, EASING_SETTLE) * (1 - (Number.isFinite(close) ? enterProgress(t, close, OPEN_FOR, EASING_SETTLE) : 0));
  });
  const totalH = headH + sections.length * rowH + Math.max(...wrapped.map((l) => codeH(l.length)));
  let y = Math.max(pad, (H - totalH) / 2);

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 0 0 ${leave * 100}%)`, scale: `${drift(frame, fps, 0.005)}` }}>
      {head ? (
        <div style={{ position: "absolute", left: pad, top: y, fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
          {head.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : null}
      {(() => {
        y += headH;
        return sections.map((s, i) => {
          const rowTop = y;
          const open = opened[i];
          const h = codeH(wrapped[i].length) * open;
          y += rowH + h;
          const arrive = enterProgress(t, 0.1 + i * 0.08, 0.4, EASING_SETTLE);
          const lit = open > 0.5;
          const chars = Math.max(0, Math.floor((t - windows[i].open - OPEN_FOR * 0.6) * charsPerSecond));
          const fit = fitBlock({ text: s.title, maxWidth: colW * 0.7 - rowTitle * 2, maxHeight: rowTitle * 1.1, maxSize: rowTitle, maxLines: 1, width: display });
          let before = 0;
          return (
            <div key={i}>
              <div style={{ position: "absolute", left: pad, top: rowTop, width: colW, height: rowH, borderTop: `${Math.max(2, short * 0.005)}px solid ${ink}`, clipPath: `inset(0 ${(1 - arrive) * 100}% 0 0)` }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${open * 100}%`, background: accentColor }} />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: rowTitle * 0.5, padding: `0 ${short * 0.02}px`, color: lit ? inkOn(accentColor) : ink }}>
                  <span style={{ fontSize: rowTitle, fontWeight: 800, width: rowTitle * 1.2, letterSpacing: `${POSTER_TRACKING}em` }}>{i + 1}</span>
                  <span style={{ fontSize: Math.max(short * 0.045, fit.size), fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, flex: 1 }}>{fit.lines[0]}</span>
                  {s.meta ? <span style={{ fontSize: Math.min(short * 0.045, (colW * 0.25) / Math.max(0.01, small(s.meta))), fontWeight: 600, letterSpacing: "-0.02em" }}>{s.meta}</span> : null}
                </div>
              </div>
              {h > 0.5 ? (
                <div style={{ position: "absolute", left: pad, top: rowTop + rowH, width: colW, height: h, overflow: "hidden" }}>
                  <div style={{ padding: `${short * 0.025}px ${short * 0.04}px`, fontFamily: mono.fontFamily, fontSize: codeSize, lineHeight: 1.5, whiteSpace: "pre" }}>
                    {wrapped[i].map((line, j) => {
                      const reveal = Math.max(0, Math.min(lineLength(line), chars - before));
                      before += lineLength(line);
                      return (
                        <div key={j}>
                          <CodeLine tokens={line} theme={palette} reveal={reveal} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          );
        });
      })()}
    </AbsoluteFill>
  );
};

/**
 * Steps as rows that open one at a time. The open step's row fills with
 * colour from the left and its code is written out beneath it; then it closes
 * as the next one opens, and the last stays open. With `holdSeconds` the
 * steps wipe off.
 */
export const CodeAccordion: React.FC<CodeAccordionProps> = ({
  sections = DEFAULT_SECTIONS,
  activeIndex,
  title = "Add it to your project",
  stepSeconds = 0.75,
  charsPerSecond = 70,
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
      <AccordionBody {...{ sections, activeIndex, title, stepSeconds, charsPerSecond, holdSeconds, accentColor, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
