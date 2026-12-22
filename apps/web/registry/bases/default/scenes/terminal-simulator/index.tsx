import { loadFont } from "@remotion/google-fonts/JetBrainsMono";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { fitMono, MONO_ADVANCE } from "@/remotion/lib/code-syntax";
import {
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

const mono = loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });

export type TerminalStepTone = "info" | "success" | "warn" | "error";

export type TerminalStep = {
  /** Log text printed once the step starts. */
  text: string;
  /** How the step resolves: drives its glyph and colour. */
  tone?: TerminalStepTone;
  /** Right-aligned timing printed on resolve, e.g. `"412ms"`. */
  duration?: string;
  /** Seconds the step spins before resolving. `info` steps barely spin. */
  work?: number;
};

export type TerminalSimulatorProps = {
  /** Command typed at the prompt before anything runs. */
  command?: string;
  /** Steps printed one after another once the command is submitted. */
  steps?: TerminalStep[];
  /** Last line, set on a slab of `accentColor` when the run finishes. */
  summary?: string;
  /** Prompt prefix, e.g. a working directory. */
  prompt?: string;
  /** Small heading above the terminal. */
  title?: string;
  /** Shell label beside the heading. */
  shell?: string;
  /** Colour of the caret and the summary slab. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before the terminal wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
  /** Multiplies the fitted type size. */
  zoom?: number;
  /** Display face for the heading. The log is set in JetBrains Mono. */
  fontFamily?: string;
};

const DEFAULT_STEPS: TerminalStep[] = [
  { text: "resolving registry items", duration: "128ms" },
  { text: "compiling 6 scene blocks", duration: "1.4s", work: 0.6 },
  { text: "emitting public registry JSON", duration: "212ms" },
  { text: "validating peer dependencies", duration: "94ms" },
];
const TYPE_AT = 0.35;
const TYPING_CPS = 26;
const EXIT_FOR = 0.4;
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

/** When the command is submitted, when each step starts and resolves, and when the summary lands. */
export function runTimes(command: string, steps: TerminalStep[]) {
  const submit = TYPE_AT + command.length / TYPING_CPS + 0.25;
  let at = submit + 0.15;
  const timed = steps.map((step) => {
    const starts = at;
    const resolves = starts + (step.tone === "info" ? 0.14 : step.work ?? 0.42);
    at = resolves + 0.1;
    return { starts, resolves };
  });
  return { submit, steps: timed, summary: at + 0.15 };
}

const toneColor = (tone: TerminalStepTone | undefined, ink: string): string =>
  tone === "error" ? POSTER.red : tone === "warn" ? POSTER.gold : tone === "info" ? mixColor(ink, POSTER.ink, 0.4) : POSTER.teal;

type BodyProps = Required<Omit<TerminalSimulatorProps, "backgroundColor" | "holdSeconds" | "theme">> & Pick<TerminalSimulatorProps, "holdSeconds"> & { field: string };

const TerminalBody: React.FC<BodyProps> = ({ command, steps, summary, prompt, title, shell, accentColor, holdSeconds, speed, zoom, field, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const dim = mixColor(ink, field, 0.45);
  const pad = short * 0.07;
  const times = runTimes(command, steps);
  const headSize = short * 0.048;
  const headH = title || shell ? headSize * 1.6 + short * 0.03 : 0;
  const promptText = `${prompt} ❯ `;
  const lines = [promptText + command, ...steps.map((s) => `⠿ ${s.text}  ${s.duration ?? ""}`), summary];
  // Long lines wrap at the frame edge instead of shrinking the whole log.
  const fit = fitMono({ lengths: lines.map((l) => l.length), width: W - pad * 2, height: H - pad * 2 - headH - short * 0.03, maxSize: short * 0.06, minSize: short * 0.032, lineHeight: 1.6 });
  const size = fit.size * zoom;
  const lineH = size * 1.6;
  const blockH = lines.reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / fit.cols)), 0) * lineH;
  const top = Math.max(pad + headH, (H - blockH) / 2 + headH / 2);
  const typed = Math.max(0, Math.min(command.length, Math.floor((t - TYPE_AT) * TYPING_CPS)));
  const caretOn = t < times.submit && (typed < command.length || Math.floor(t * 2.4) % 2 === 0);
  const summaryIn = enterProgress(t, times.summary, 0.45, EASING_SETTLE);
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.02, 0.4, EASING_SETTLE);

  return (
    <AbsoluteFill style={{ color: ink, clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      {title || shell ? (
        <div style={{ position: "absolute", left: pad, right: pad, top: top - headH, display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily, fontSize: headSize, whiteSpace: "nowrap" }}>
          <span style={{ fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{title}</span>
          {shell ? <span style={{ fontWeight: 600, letterSpacing: "-0.02em", color: dim }}>{shell}</span> : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: pad, top, width: W - pad * 2, fontFamily: mono.fontFamily, fontSize: size, lineHeight: `${lineH}px`, fontWeight: 500, whiteSpace: "pre-wrap", wordBreak: "break-all", scale: `${drift(frame, fps, 0.004)}`, transformOrigin: "0% 0%" }}>
        <div>
          <span style={{ color: dim }}>{promptText}</span>
          <span style={{ fontWeight: 700 }}>{command.slice(0, typed)}</span>
          {caretOn ? <span style={{ display: "inline-block", width: size * MONO_ADVANCE, height: lineH * 0.72, background: accentColor, verticalAlign: "-0.15em" }} /> : null}
        </div>
        {steps.map((step, i) => {
          const { starts, resolves } = times.steps[i];
          if (t < starts) return null;
          const done = t >= resolves;
          const glyph = done ? (step.tone === "error" ? "✕" : step.tone === "warn" ? "!" : step.tone === "info" ? "·" : "✓") : SPIN[Math.floor(t * 14) % SPIN.length];
          const color = done ? toneColor(step.tone, ink) : dim;
          const print = enterProgress(t, starts, 0.18, EASING_SETTLE);
          return (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: size, clipPath: `inset(0 ${(1 - print) * 100}% 0 0)` }}>
              <span>
                <span style={{ color, fontWeight: 700 }}>{glyph} </span>
                <span style={{ color: done ? ink : dim }}>{step.text}</span>
              </span>
              {done && step.duration ? <span style={{ color: dim, whiteSpace: "nowrap", flexShrink: 0 }}>{step.duration}</span> : null}
            </div>
          );
        })}
        {summary && summaryIn > 0 ? (
          <div style={{ position: "relative", marginTop: lineH * 0.4, display: "inline-block" }}>
            {/* The run ends on a slab: the result the viewer came for. */}
            <div style={{ position: "absolute", left: -size * 0.4, right: -size * 0.4, top: 0, bottom: 0, background: accentColor, clipPath: `inset(0 ${(1 - summaryIn) * 100}% 0 0)` }} />
            <span style={{ position: "relative", color: summaryIn > 0.5 ? inkOn(accentColor) : ink, fontWeight: 700 }}>{summary}</span>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * A command run large across the frame. It is typed at the prompt, then each
 * step prints with a spinner that resolves to its glyph and timing; the run
 * ends with the summary on a slab of colour. With `holdSeconds` it wipes off.
 */
export const TerminalSimulator: React.FC<TerminalSimulatorProps> = ({
  command = "pnpm registry:build",
  steps = DEFAULT_STEPS,
  summary = "6 blocks · 1.9 MB · done in 4.2s",
  prompt = "~/remotion-ui",
  title = "Build output",
  shell = "zsh",
  accentColor = POSTER.gold,
  backgroundColor,
  theme = "dark",
  holdSeconds,
  speed = 1,
  zoom = 1,
  fontFamily = POSTER_FONT,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <TerminalBody {...{ command, steps, summary, prompt, title, shell, accentColor, holdSeconds, speed, zoom, field, fontFamily }} />
    </PosterFrame>
  );
};
