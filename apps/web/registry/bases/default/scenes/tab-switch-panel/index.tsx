import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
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
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type PanelRow = {
  label: string;
  value: string;
};

export type PanelTab = {
  /** Text on the tab. Keep it to a word or two. */
  label: string;
  /** Headline inside the panel. */
  title: string;
  /** Line under the headline. */
  summary?: string;
  rows?: PanelRow[];
};

export type TabSwitchPanelProps = {
  tabs?: PanelTab[];
  /** Small line above the tabs: the app or workspace. Omit to drop it. */
  windowTitle?: string;
  /** Tab shown when the scene opens. */
  startIndex?: number;
  /** Second the first switch fires. */
  firstSwitchAtSeconds?: number;
  /** Seconds between switches after the first. */
  switchEverySeconds?: number;
  /** How long one tab-to-tab move takes. */
  transitionSeconds?: number;
  /** Seconds before the panel wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the slab under the active tab. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_TABS: PanelTab[] = [
  { label: "Overview", title: "1,284 renders", summary: "Up 18% against last week.", rows: [{ label: "Queued", value: "12" }, { label: "Median render", value: "41s" }, { label: "Failures", value: "0.4%" }] },
  { label: "Renders", title: "launch-teaser.mp4", summary: "1080p · 30fps · finished 2m ago.", rows: [{ label: "Frames", value: "1,800" }, { label: "Codec", value: "H.264" }, { label: "Output", value: "68 MB" }] },
  { label: "Team", title: "9 collaborators", summary: "Three joined this month.", rows: [{ label: "Editors", value: "5" }, { label: "Reviewers", value: "3" }, { label: "Owners", value: "1" }] },
  { label: "Billing", title: "Studio plan", summary: "Renews on 12 March.", rows: [{ label: "Seats", value: "9 of 12" }, { label: "Render minutes", value: "740" }, { label: "Next invoice", value: "$312" }] },
];
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);
const EXIT_FOR = 0.4;

/**
 * The tab being left, the tab being reached and how far the move has got.
 * Visits every tab once from `start`, then holds on the last.
 */
export function tabState(t: number, count: number, start: number, first: number, every: number, move: number): { from: number; to: number; progress: number } {
  const begin = Math.min(Math.max(0, start), Math.max(0, count - 1));
  // Starting on the last tab would leave nothing to visit: go back one instead.
  const step = begin === count - 1 && count > 1 ? -1 : 1;
  const moves = step === 1 ? count - 1 - begin : 1;
  const done = Math.max(0, Math.min(moves, Math.floor((t - first) / Math.max(0.05, every)) + 1));
  const from = begin + step * Math.max(0, done - 1);
  if (done === 0) return { from: begin, to: begin, progress: 1 };
  const at = first + (done - 1) * every;
  return { from, to: from + step, progress: enterProgress(t, at, move, MOVE) };
}

type BodyProps = Required<Omit<TabSwitchPanelProps, "backgroundColor" | "theme" | "holdSeconds" | "windowTitle">> &
  Pick<TabSwitchPanelProps, "holdSeconds" | "windowTitle"> & { field: string };

const PanelBody: React.FC<BodyProps> = ({ tabs, windowTitle, startIndex, firstSwitchAtSeconds, switchEverySeconds, transitionSeconds, holdSeconds, accentColor, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.08;
  const colW = W - pad * 2;
  const n = tabs.length;
  if (n === 0) return null;

  const titleSize = short * 0.045;
  const top = pad + (windowTitle ? titleSize * 1.6 : 0);
  // One size for every tab label, as large as the shared row allows.
  const tabPadX = short * 0.025;
  const tabSize = Math.min(short * 0.06, (colW - tabPadX * 2 * n - short * 0.01 * (n - 1)) / Math.max(0.01, tabs.reduce((sum, tab) => sum + display(tab.label), 0)));
  const tabSizeFloor = Math.max(short * 0.04, tabSize);
  const tabW = tabs.map((tab) => display(tab.label) * tabSizeFloor + tabPadX * 2);
  const tabX = tabW.map((_, i) => tabW.slice(0, i).reduce((a, b) => a + b, 0) + i * short * 0.01);
  const tabH = tabSizeFloor * 1.7;
  const { from, to, progress } = tabState(t, n, startIndex, firstSwitchAtSeconds, switchEverySeconds, transitionSeconds);
  const slab = { x: interpolate(progress, [0, 1], [tabX[from], tabX[to]]), w: interpolate(progress, [0, 1], [tabW[from], tabW[to]]) };
  const dir = to >= from ? 1 : -1;

  const panelTop = top + tabH + short * 0.05;
  const panelH = H - panelTop - pad;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.05, 0.5, EASING_SETTLE);

  const panel = (tab: PanelTab) => {
    const rows = tab.rows ?? [];
    const head = fitBlock({ text: tab.title, maxWidth: colW, maxHeight: panelH * 0.38, maxSize: short * 0.13, maxLines: 2, width: display });
    const sum = tab.summary ? fitBlock({ text: tab.summary, maxWidth: colW, maxHeight: short * 0.12, maxSize: short * 0.052, maxLines: 2, lineHeight: 1.2, width: small }) : undefined;
    const rowSize = Math.max(short * 0.045, Math.min(short * 0.055, (panelH * 0.4) / Math.max(1, rows.length) / 1.7));
    return (
      <div style={{ width: colW }}>
        <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 1.0, letterSpacing: `${POSTER_TRACKING}em` }}>
          {head.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        {sum ? (
          <div style={{ marginTop: short * 0.015, fontSize: sum.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            {sum.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
        <div style={{ marginTop: short * 0.04 }}>
          {rows.map((row) => (
            <div key={row.label} style={{ display: "flex", justifyContent: "space-between", borderTop: `${Math.max(2, short * 0.004)}px solid ${ink}`, padding: `${rowSize * 0.3}px 0`, fontSize: rowSize }}>
              <span style={{ fontWeight: 600, letterSpacing: "-0.02em" }}>{row.label}</span>
              <span style={{ fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      {windowTitle ? <div style={{ position: "absolute", left: pad, top: pad, fontSize: titleSize, fontWeight: 600, letterSpacing: "-0.02em" }}>{windowTitle}</div> : null}
      <div style={{ position: "absolute", left: pad + slab.x, top, width: slab.w, height: tabH, background: accentColor }} />
      {tabs.map((tab, i) => {
        const lit = (i === to && progress > 0.5) || (i === from && progress <= 0.5);
        return (
          <div key={tab.label + i} style={{ position: "absolute", left: pad + tabX[i], top, width: tabW[i], height: tabH, display: "flex", alignItems: "center", justifyContent: "center", fontSize: tabSizeFloor, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, color: lit ? inkOn(accentColor) : ink }}>
            {tab.label}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: pad, top: panelTop, width: colW, height: panelH, overflow: "hidden" }}>
        {/* The new panel pushes the old one out in the direction the slab moved. */}
        <div style={{ position: "absolute", left: 0, top: 0, translate: from === to ? undefined : `${-dir * progress * (colW + pad)}px 0` }}>{panel(tabs[from])}</div>
        {from !== to ? <div style={{ position: "absolute", left: 0, top: 0, translate: `${dir * (1 - progress) * (colW + pad)}px 0` }}>{panel(tabs[to])}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Tabs that switch: a slab of colour slides along the tab row to the next
 * tab, and the new panel pushes the old one out in the same direction. Every
 * tab is visited once, then the last holds. With `holdSeconds` it wipes off.
 */
export const TabSwitchPanel: React.FC<TabSwitchPanelProps> = ({
  tabs = DEFAULT_TABS,
  windowTitle = "Northstar Studio",
  startIndex = 0,
  firstSwitchAtSeconds = 0.95,
  switchEverySeconds = 0.9,
  transitionSeconds = 0.5,
  holdSeconds,
  accentColor = POSTER.gold,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const switches = Array.from({ length: Math.max(1, tabs.length - 1) }, (_, i) => [firstSwitchAtSeconds + i * switchEverySeconds + transitionSeconds * 0.2, firstSwitchAtSeconds + i * switchEverySeconds + transitionSeconds * 0.8] as const);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={switches}>
      <PanelBody {...{ tabs, windowTitle, startIndex, firstSwitchAtSeconds, switchEverySeconds, transitionSeconds, holdSeconds, accentColor, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
