import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  inkOn,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_CUT_IN, EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type ToastTone = "info" | "success" | "warn" | "error";

export type Toast = {
  title: string;
  /** Second line. Omit for a single-line toast. */
  body?: string;
  /** Trailing timestamp or source on the title row. */
  meta?: string;
  tone?: ToastTone;
  /** Second this toast arrives. Omit to fall back to the even stagger. */
  atSeconds?: number;
  /** Seconds it stays up before dismissing itself. Overrides `lifeSeconds`. */
  holdFor?: number;
};

export type NotificationStackProps = {
  toasts?: Toast[];
  /** Corner the stack is anchored to. Bottom anchors grow upward. */
  align?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  /** Second the first toast arrives. */
  startAtSeconds?: number;
  /** Seconds between arrivals, for toasts without their own `atSeconds`. */
  staggerSeconds?: number;
  /** Default seconds a toast stays up. */
  lifeSeconds?: number;
  /** The toast's colour drains away over its life. Turn off for solid toasts. */
  showProgress?: boolean;
  /** Colour of `warn` toasts. */
  accentColor?: string;
  /** Colour left behind as a toast drains: ink or paper. */
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_TOASTS: Toast[] = [
  { title: "Render finished", body: "launch-teaser.mp4 · 1080p", tone: "success", meta: "now" },
  { title: "3 new comments", body: "Mina left notes on scene 4", tone: "info", meta: "1m" },
  { title: "Storage at 86%", body: "Archive old renders to free space", tone: "warn", meta: "2m" },
  { title: "Upload failed", body: "b-roll-rooftop.mov · retrying", tone: "error", meta: "2m" },
];

const ENTER_FOR = 0.42;
const LEAVE_FOR = 0.3;
/** The gap closes after the toast has gone sideways. */
const CLOSE_FOR = 0.28;

export const toneColor = (tone: ToastTone, accentColor: string): string =>
  tone === "success" ? POSTER.teal : tone === "error" ? POSTER.red : tone === "warn" ? accentColor : POSTER.paper;

/** When a toast arrives and when it starts to leave, in scene seconds. */
export function toastTimes(toasts: Toast[], startAtSeconds: number, staggerSeconds: number, lifeSeconds: number) {
  return toasts.map((toast, i) => {
    const at = toast.atSeconds ?? startAtSeconds + staggerSeconds * i;
    return { at, leaveAt: at + ENTER_FOR + Math.max(0, toast.holdFor ?? lifeSeconds) };
  });
}

type BodyProps = Required<Omit<NotificationStackProps, "theme">> & { drained: string };

const StackBody: React.FC<BodyProps> = ({
  toasts,
  align,
  startAtSeconds,
  staggerSeconds,
  lifeSeconds,
  showProgress,
  accentColor,
  drained,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);

  const margin = short * 0.05;
  const width = portrait ? W - margin * 2 : Math.min(W - margin * 2, Math.max(W * 0.38, short * 0.75));
  const pad = short * 0.028;
  const gap = short * 0.018;
  const right = align.endsWith("right");
  const bottom = align.startsWith("bottom");
  const times = toastTimes(toasts, startAtSeconds, staggerSeconds, lifeSeconds);

  const laid = toasts.map((toast) => {
    const metaSize = toast.meta ? short * 0.045 : 0;
    const metaW = toast.meta ? label(toast.meta) * metaSize + pad : 0;
    const glyph = short * 0.05;
    const title = fitBlock({
      text: toast.title,
      maxWidth: width - pad * 2 - glyph * 1.4 - metaW,
      maxHeight: short * 0.19,
      maxSize: short * 0.058,
      maxLines: 3,
      width: display,
    });
    const body = toast.body
      ? fitBlock({ text: toast.body, maxWidth: width - pad * 2 - glyph * 1.4, maxHeight: short * 0.16, maxSize: short * 0.045, maxLines: 3, lineHeight: 1.2, width: label })
      : undefined;
    const h = pad * 2 + title.lines.length * title.size * 1.05 + (body ? body.lines.length * body.size * 1.2 + pad * 0.3 : 0);
    return { title, body, metaSize, glyph, h };
  });

  const state = times.map(({ at, leaveAt }) => {
    const arrive = enterProgress(t, at, ENTER_FOR, EASING_CUT_IN);
    const away = enterProgress(t, leaveAt, LEAVE_FOR, EASING_CUT_OUT);
    const room = enterProgress(t, at, ENTER_FOR * 0.7, EASING_SETTLE) * (1 - enterProgress(t, leaveAt + LEAVE_FOR * 0.6, CLOSE_FOR, EASING_SETTLE));
    const life = Math.min(1, Math.max(0, (t - at - ENTER_FOR) / Math.max(0.01, leaveAt - at - ENTER_FOR)));
    return { arrive, away, room, life, live: t >= at && away < 1 };
  });

  return (
    <AbsoluteFill style={{ fontFamily, pointerEvents: "none", overflow: "hidden", whiteSpace: "nowrap" }}>
      {toasts.map((toast, i) => {
        const s = state[i];
        if (!s.live) return null;
        const { title, body, metaSize, glyph, h } = laid[i];
        // Newest sits at the corner; older ones are pushed along by the room the newer ones take.
        const offset = toasts.reduce((sum, _, j) => (j !== i && times[j].at > times[i].at ? sum + state[j].room * (laid[j].h + gap) : sum), 0);
        const tone = toneColor(toast.tone ?? "info", accentColor);
        const out = (1 - s.arrive + s.away) * (width + margin);
        const x = right ? W - margin - width + out : margin - out;
        const y = bottom ? H - margin - h - offset : margin + offset;
        const colored = showProgress ? 1 - s.life : 1;
        const layer = (ground: string) => (
          <div style={{ position: "absolute", inset: 0, background: ground, color: inkOn(ground), padding: pad, boxSizing: "border-box", display: "flex", gap: glyph * 0.4 }}>
            <svg width={glyph} height={glyph} viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: title.size * 0.05 }}>
              <circle cx={12} cy={12} r={11} fill={inkOn(ground)} />
              <rect x={10.5} y={toast.tone === "error" || toast.tone === "warn" ? 5.5 : 9.5} width={3} height={toast.tone === "error" || toast.tone === "warn" ? 8 : 9} fill={ground} />
              <rect x={10.5} y={toast.tone === "error" || toast.tone === "warn" ? 15.5 : 5.5} width={3} height={3} fill={ground} />
            </svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontSize: title.size, fontWeight: 800, lineHeight: 1.05, letterSpacing: `${POSTER_TRACKING * 0.7}em` }}>
                  {title.lines.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
                {toast.meta ? <span style={{ fontSize: metaSize, fontWeight: 600 }}>{toast.meta}</span> : null}
              </div>
              {body ? (
                <div style={{ marginTop: pad * 0.3, fontSize: body.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
                  {body.lines.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        );
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width, height: h }}>
            {layer(drained)}
            {/* The colour is the timer: it drains toward the anchored edge. */}
            <div style={{ position: "absolute", inset: 0, clipPath: right ? `inset(0 0 0 ${(1 - colored) * 100}%)` : `inset(0 ${(1 - colored) * 100}% 0 0)` }}>
              {layer(tone)}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Toasts as slabs of their tone's colour. Each one slides in from the
 * anchored edge and pushes the others along; its colour then drains away as
 * the toast's own timer, and when it is gone the toast slides back out and the
 * gap closes. Transparent, so lay it over the app it belongs to.
 */
export const NotificationStack: React.FC<NotificationStackProps> = ({
  toasts = DEFAULT_TOASTS,
  align = "top-right",
  startAtSeconds = 0.3,
  staggerSeconds = 0.62,
  lifeSeconds = 2.3,
  showProgress = true,
  accentColor = POSTER.gold,
  theme = "dark",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => (
  <PosterFrame background="transparent" fontFamily={fontFamily} speed={speed} blur={[]}>
    <StackBody
      {...{ toasts, align, startAtSeconds, staggerSeconds, lifeSeconds, showProgress, accentColor, fontFamily, speed }}
      drained={theme === "light" ? POSTER.paper : POSTER.ink}
    />
  </PosterFrame>
);
