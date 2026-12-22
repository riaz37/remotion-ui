import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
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

export type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

export type ChatToPreviewProps = {
  /** The exchange, in order. User turns are typed and sent; assistant turns stream. */
  messages?: ChatMessage[];
  /** Title the finished preview shows. */
  previewTitle?: string;
  /** Line under the preview title. */
  previewCaption?: string;
  /** Name of the preview surface, in its header. */
  previewLabel?: string;
  /** Address shown in the preview header while it loads. */
  previewUrl?: string;
  /** Placeholder in the composer before anything is typed. */
  placeholder?: string;
  /** Colour the preview floods with when it is built. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before both panes wipe off. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_MESSAGES: ChatMessage[] = [
  { role: "user", text: "Open on a title card with a warm accent." },
  { role: "assistant", text: "Building a centred title scene on a red field." },
];
const TYPE_CPS = 38;
const STREAM_WPS = 8;
const T = { start: 0.5, beforeSend: 0.2, send: 0.34, think: 0.62, gap: 0.3, flood: 0.55 } as const;
const EXIT_FOR = 0.4;

export type Turn = { message: ChatMessage; typeFrom: number; landAt: number; doneAt: number };

/** When each turn is typed, lands in the thread and finishes, and when the preview is built. */
export function chatTurns(messages: ChatMessage[]): { turns: Turn[]; buildFrom: number; builtAt: number } {
  let at = T.start;
  const turns = messages.map((message) => {
    if (message.role === "user") {
      const typeFrom = at;
      const landAt = typeFrom + message.text.length / TYPE_CPS + T.beforeSend + T.send;
      at = landAt + T.gap;
      return { message, typeFrom, landAt, doneAt: landAt };
    }
    const landAt = at + T.think;
    const doneAt = landAt + message.text.split(/\s+/).filter(Boolean).length / STREAM_WPS;
    at = doneAt + T.gap;
    return { message, typeFrom: landAt, landAt, doneAt };
  });
  const answers = turns.filter((t) => t.message.role === "assistant");
  const buildFrom = answers.length ? answers[0].landAt : at;
  const builtAt = answers.length ? answers[answers.length - 1].doneAt + 0.2 : at;
  return { turns, buildFrom, builtAt };
}

type BodyProps = Required<Omit<ChatToPreviewProps, "backgroundColor" | "holdSeconds" | "theme" | "previewUrl">> &
  Pick<ChatToPreviewProps, "holdSeconds" | "previewUrl"> & { field: string };

const ChatBody: React.FC<BodyProps> = ({ messages, previewTitle, previewCaption, previewLabel, previewUrl, placeholder, accentColor, holdSeconds, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.06;
  const { turns, buildFrom, builtAt } = chatTurns(messages);

  const chat = portrait ? { x: pad, y: pad, w: W - pad * 2, h: (H - pad * 3) * 0.48 } : { x: pad, y: pad, w: (W - pad * 3) * 0.42, h: H - pad * 2 };
  const view = portrait ? { x: pad, y: chat.y + chat.h + pad, w: W - pad * 2, h: H - chat.h - pad * 3 } : { x: chat.x + chat.w + pad, y: pad, w: W - chat.w - pad * 3, h: H - pad * 2 };
  const stroke = Math.max(3, short * 0.006);
  const bubbleW = chat.w * 0.88;
  const inner = short * 0.022;
  // One cap for every bubble; a long one takes more lines first.
  const fits = turns.map((turn) => fitBlock({ text: turn.message.text, maxWidth: bubbleW - inner * 2, maxHeight: chat.h * 0.42, maxSize: short * 0.064, maxLines: 6, lineHeight: 1.15, width: display }));
  const composerSize = short * 0.045;
  const composerH = composerSize * 2.2;

  // The composer types the current user turn.
  const typing = turns.find((turn) => turn.message.role === "user" && t >= turn.typeFrom && t < turn.landAt);
  const typedChars = typing ? Math.min(typing.message.text.length, Math.floor((t - typing.typeFrom) * TYPE_CPS)) : 0;
  const composerText = typing ? typing.message.text.slice(0, typedChars) : placeholder;
  const composerFit = Math.min(composerSize, (chat.w - inner * 2) / Math.max(0.01, small(composerText)));

  // Landed bubbles stack up from the composer; the newest pushes the rest up.
  const landed = turns.map((turn, i) => ({ turn, i, p: enterProgress(t, turn.landAt, 0.35, EASING_SETTLE) })).filter((b) => b.p > 0);
  const heights = landed.map(({ i }) => fits[i].lines.length * fits[i].size * 1.15 + inner * 2);
  const gap = short * 0.018;
  let cursor = chat.y + chat.h - composerH - gap;

  const build = enterProgress(t, buildFrom, Math.max(0.2, builtAt - buildFrom), EASING_SETTLE);
  const flood = enterProgress(t, builtAt, T.flood, EASING_SETTLE);
  const titleIn = enterProgress(t, builtAt + T.flood * 0.6, 0.45, EASING_SETTLE);
  const headSize = short * 0.045;
  const viewHead = headSize * 2;
  const bodyH = view.h - viewHead;
  const big = fitBlock({ text: previewTitle, maxWidth: view.w - short * 0.1, maxHeight: bodyH * 0.45, maxSize: short * 0.13, maxLines: 3, width: display });
  const cap = previewCaption ? fitBlock({ text: previewCaption, maxWidth: view.w - short * 0.1, maxHeight: bodyH * 0.2, maxSize: short * 0.05, maxLines: 2, lineHeight: 1.2, width: small }) : undefined;
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.02, 0.4, EASING_SETTLE);
  const status = flood > 0.5 ? "Ready" : build > 0 ? `Building ${Math.round(build * 100)}%` : "Idle";
  const headLine = previewUrl ?? previewLabel;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      <div style={{ position: "absolute", left: chat.x, top: chat.y, width: chat.w, height: chat.h, overflow: "hidden" }}>
        {landed
          .map((b, k) => ({ ...b, h: heights[k] }))
          .reverse()
          .map(({ turn, i, p, h }) => {
            const user = turn.message.role === "user";
            const fit = fits[i];
            const words = turn.message.text.split(/\s+/).filter(Boolean);
            const shownWords = user ? words.length : Math.min(words.length, Math.floor((t - turn.landAt) * STREAM_WPS) + 1);
            const ground = user ? ink : mixColor(field, accentColor, 0.35);
            const top = cursor - h * p;
            cursor = top - gap;
            let left = shownWords;
            return (
              <div key={i} style={{ position: "absolute", top: top - chat.y, [user ? "right" : "left"]: 0, width: bubbleW, padding: inner, boxSizing: "border-box", background: ground, color: inkOn(ground), translate: user ? `${(1 - p) * chat.w * 0.3}px 0` : undefined, clipPath: user ? undefined : `inset(0 ${(1 - p) * 100}% 0 0)` }}>
                <div style={{ fontSize: fit.size, fontWeight: 800, lineHeight: 1.15, letterSpacing: `${POSTER_TRACKING * 0.8}em` }}>
                  {fit.lines.map((line, li) => {
                    const lw = line.split(" ");
                    const shown = lw.slice(0, Math.max(0, left)).join(" ");
                    left -= lw.length;
                    return <div key={li}>{shown || "\u00a0"}</div>;
                  })}
                </div>
              </div>
            );
          })}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: composerH, borderTop: `${stroke}px solid ${ink}`, display: "flex", alignItems: "center", fontSize: composerFit, fontWeight: 600, letterSpacing: "-0.02em", color: typing ? ink : mixColor(ink, field, 0.55) }}>
          {composerText}
          {typing ? <span style={{ display: "inline-block", width: stroke * 1.5, height: composerSize, background: accentColor, marginLeft: composerSize * 0.08 }} /> : null}
        </div>
      </div>
      <div style={{ position: "absolute", left: view.x, top: view.y, width: view.w, height: view.h, border: `${stroke}px solid ${ink}`, boxSizing: "border-box", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: viewHead, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${short * 0.025}px`, fontSize: Math.min(headSize, (view.w * 0.6) / Math.max(0.01, small(headLine))), fontWeight: 600, letterSpacing: "-0.02em", borderBottom: `${stroke}px solid ${ink}` }}>
          <span>{headLine}</span>
          <span style={{ fontSize: headSize, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{status}</span>
        </div>
        {/* The load bar is the build: it fills as the answer streams. */}
        <div style={{ position: "absolute", left: 0, top: viewHead - stroke, height: stroke * 2.5, width: `${build * 100}%`, background: accentColor }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: viewHead, background: accentColor, clipPath: `inset(${(1 - flood) * 100}% 0 0 0)` }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: viewHead, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: inkOn(accentColor), textAlign: "center", clipPath: `inset(0 ${(1 - titleIn) * 100}% 0 0)`, scale: `${drift(frame, fps, 0.008)}` }}>
          <div style={{ fontSize: big.size, fontWeight: 800, lineHeight: 1.0, letterSpacing: `${POSTER_TRACKING}em` }}>
            {big.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          {cap ? (
            <div style={{ marginTop: short * 0.02, fontSize: cap.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {cap.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
        {build > 0 && flood < 1 ? (
          // Placeholder blocks stand in for the page while it builds.
          <div style={{ position: "absolute", left: view.w * 0.15, right: view.w * 0.15, top: viewHead + bodyH * 0.3, display: "flex", flexDirection: "column", gap: bodyH * 0.06, alignItems: "center", opacity: 1 - flood }}>
            {[0.7, 1, 0.5].map((w, k) => (
              <div key={k} style={{ height: bodyH * (k === 1 ? 0.12 : 0.05), width: `${w * interpolate(build, [k * 0.25, k * 0.25 + 0.5], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`, background: mixColor(field, ink, 0.15) }} />
            ))}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * A prompt turned into a page. The request is typed and sent, the answer
 * streams in word by word while the preview's load bar fills and its page
 * blocks in, and once the answer is done the preview floods with colour and
 * its title lands. With `holdSeconds` both panes wipe off.
 */
export const ChatToPreview: React.FC<ChatToPreviewProps> = ({
  messages = DEFAULT_MESSAGES,
  previewTitle = "Ship the scene",
  previewCaption = "Centred title on a red field",
  previewLabel = "Preview",
  previewUrl,
  placeholder = "Describe the scene…",
  accentColor = POSTER.red,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <ChatBody {...{ messages, previewTitle, previewCaption, previewLabel, previewUrl, placeholder, accentColor, holdSeconds, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
