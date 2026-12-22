import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  placeWords,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type CommentCalloutProps = {
  /** The viewer comment being answered. */
  body?: string;
  /** Display name of the commenter. */
  author?: string;
  /** Social handle. */
  handle?: string;
  /** Avatar initials. Falls back to the first two letters of `author`. */
  initials?: string;
  /** Relative time next to the handle, e.g. "2h". */
  timestamp?: string;
  /** Words of `body` the marker sweeps under, matched case-insensitively. */
  highlight?: string;
  /** The answer typed back. Omit to end on the comment. */
  reply?: string;
  /** Line above the reply. */
  replyLabel?: string;
  /** Like count before the comment is hearted. */
  likes?: number;
  /** Marker and heart colour. */
  accentColor?: string;
  /** Colour of the reply slab. */
  replyColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before everything wipes off to the right. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const T = { arrive: 0.1, mark: 0.75, markFor: 0.6, heart: 1.45, reply: 1.8, typePerChar: 0.028 } as const;
const EXIT_FOR = 0.45;

/** Indexes of the words in `body` that `highlight` covers. Empty when it is not there. */
export function highlightWords(body: string, highlight?: string): number[] {
  const words = body.trim().split(/\s+/).filter(Boolean);
  if (!highlight?.trim()) return [];
  const at = body.trim().split(/\s+/).join(" ").toLowerCase().indexOf(highlight.trim().split(/\s+/).join(" ").toLowerCase());
  if (at < 0) return [];
  const end = at + highlight.trim().split(/\s+/).join(" ").length;
  let cursor = 0;
  return words.flatMap((word, i) => {
    const from = cursor;
    cursor += word.length + 1;
    return from < end && from + word.length > at ? [i] : [];
  });
}

/** Characters of `text` typed by second `t`. */
export function typedChars(text: string, t: number, start: number, perChar: number): number {
  return Math.max(0, Math.min(text.length, Math.floor((t - start) / Math.max(0.001, perChar))));
}

type BodyProps = Required<Pick<CommentCalloutProps, "body" | "author" | "handle" | "timestamp" | "replyLabel" | "likes" | "fontFamily" | "speed">> &
  Pick<CommentCalloutProps, "initials" | "highlight" | "reply" | "holdSeconds"> & { field: string; accent: string; replyColor: string };

const CommentBody: React.FC<BodyProps> = ({ body, author, handle, initials, timestamp, highlight, reply, replyLabel, likes, holdSeconds, field, accent, replyColor, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const label = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.08;
  const colW = Math.min(W - pad * 2, short * 1.55);
  const left = (W - colW) / 2;

  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, T.arrive, 0.5, EASING_SETTLE) * (1 - leave);
  const lh = 1.08;
  const words = body.trim().split(/\s+/).filter(Boolean);
  const block = fitBlock({ text: words.join(" "), maxWidth: colW, maxHeight: H * (reply ? 0.4 : 0.55), maxSize: short * 0.1, maxLines: H > W ? 9 : 5, lineHeight: lh, width: display });
  const placed = placeWords(block, lh, display, "left");
  const marked = placed.length === words.length ? highlightWords(body, highlight) : [];
  const avatar = short * 0.08;
  const meta = fitBlock({ text: `${author}  ${handle} · ${timestamp}`, maxWidth: colW - avatar * 1.3 - short * 0.15, maxHeight: avatar * 1.15, maxSize: short * 0.048, maxLines: 2, lineHeight: 1.15, width: label });
  const replyFit = reply ? fitBlock({ text: reply, maxWidth: colW - short * 0.12, maxHeight: H * 0.22, maxSize: short * 0.07, maxLines: 3, lineHeight: 1.12, width: display }) : undefined;
  const replyLabelSize = short * 0.045;
  const replyH = replyFit ? short * 0.06 + replyLabelSize * 1.3 + replyFit.lines.length * replyFit.size * 1.12 : 0;
  const bodyH = block.lines.length * block.size * lh;
  const stackH = avatar + short * 0.03 + bodyH + (replyFit ? short * 0.05 + replyH : 0);
  const top = (H - stackH) / 2;
  const bodyTop = top + avatar + short * 0.03;

  // The marker sweeps the highlighted words line by line.
  const rows = [...new Set(marked.map((i) => placed[i].y))];
  const sweep = enterProgress(t, T.mark, T.markFor, EASING_SETTLE) * rows.length;
  const heart = enterProgress(t, T.heart, 0.35, EASING_SETTLE);
  const pop = 1 + 0.35 * Math.sin(Math.PI * Math.min(1, heart));
  const count = likes + (heart > 0.5 ? 1 : 0);
  const typed = reply ? typedChars(reply, t, T.reply + 0.35, T.typePerChar) : 0;
  const replyIn = enterProgress(t, T.reply, 0.45, EASING_SETTLE);
  const initialsText = (initials ?? author.slice(0, 2)).toUpperCase();

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 0 0 ${leave * 100}%)` }}>
      <div style={{ position: "absolute", left, top, width: colW, clipPath: `inset(-10% ${(1 - arrive) * 100}% -10% 0)`, scale: `${drift(frame, fps, 0.006)}`, transformOrigin: "0% 0%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: avatar * 0.3, height: avatar }}>
          <div style={{ width: avatar, height: avatar, borderRadius: "50%", background: accent, color: inkOn(accent), display: "flex", alignItems: "center", justifyContent: "center", fontSize: avatar * 0.4, fontWeight: 800 }}>{initialsText}</div>
          <div style={{ fontSize: meta.size, fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.02em", flex: 1 }}>
            {meta.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: meta.size * 0.3, fontSize: meta.size, fontWeight: 800 }}>
            <svg width={meta.size * 1.1} height={meta.size * 1.1} viewBox="0 0 24 24" style={{ scale: `${pop}` }}>
              <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill={heart > 0.5 ? accent : "none"} stroke={heart > 0.5 ? accent : ink} strokeWidth={2.4} />
            </svg>
            {count}
          </div>
        </div>
        <div style={{ position: "relative", height: bodyH, marginTop: short * 0.03 }}>
          {rows.map((y, r) => {
            const ids = marked.filter((i) => placed[i].y === y);
            const x0 = placed[ids[0]].x;
            const last = ids[ids.length - 1];
            const x1 = placed[last].x + display(words[last]) * block.size;
            const p = Math.max(0, Math.min(1, sweep - r));
            return <div key={y} style={{ position: "absolute", left: x0 - block.size * 0.08, top: y + bodyH / 2 + block.size * 0.12, width: (x1 - x0 + block.size * 0.16) * p, height: block.size * 0.9, background: accent }} />;
          })}
          {placed.length === words.length
            ? words.map((word, i) => (
                <div key={i} style={{ position: "absolute", left: placed[i].x, top: placed[i].y + bodyH / 2, fontSize: block.size, fontWeight: 800, lineHeight: lh, letterSpacing: `${POSTER_TRACKING}em`, color: marked.includes(i) && sweep > rows.indexOf(placed[i].y) + 0.5 ? inkOn(accent) : ink }}>
                  {word}
                </div>
              ))
            : block.lines.map((line) => (
                <div key={line} style={{ fontSize: block.size, fontWeight: 800, lineHeight: lh, letterSpacing: `${POSTER_TRACKING}em` }}>
                  {line}
                </div>
              ))}
        </div>
      </div>
      {replyFit ? (
        <div style={{ position: "absolute", left: left + short * 0.06, top: bodyTop + bodyH + short * 0.05, width: colW - short * 0.06, padding: short * 0.03, boxSizing: "border-box", background: replyColor, color: inkOn(replyColor), clipPath: `inset(0 0 0 ${(1 - replyIn) * 100}%)`, translate: `${(1 - replyIn) * short * 0.15}px 0` }}>
          <div style={{ fontSize: replyLabelSize, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" }}>{replyLabel}</div>
          {(() => {
            let left2 = typed;
            return replyFit.lines.map((line, i) => {
              const shown = line.slice(0, Math.max(0, left2));
              left2 -= line.length + 1;
              return (
                <div key={i} style={{ fontSize: replyFit.size, fontWeight: 800, lineHeight: 1.12, letterSpacing: `${POSTER_TRACKING}em` }}>
                  {shown || "\u00a0"}
                </div>
              );
            });
          })()}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * A viewer comment, answered. The comment wipes in set large; a marker sweeps
 * under the ask, the heart fills and the count ticks, and the reply slides in
 * underneath as a slab of colour and is typed out. With `holdSeconds` it all
 * wipes off to the right.
 */
export const CommentCallout: React.FC<CommentCalloutProps> = ({
  body = "How did you make that transition at 0:42? Need this for my channel",
  author = "Alex Chen",
  handle = "@alexmakes",
  initials,
  timestamp = "2h",
  highlight = "that transition",
  reply,
  replyLabel = "Replying",
  likes = 128,
  accentColor = POSTER.gold,
  replyColor = POSTER.teal,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <CommentBody {...{ body, author, handle, initials, timestamp, highlight, reply, replyLabel, likes, holdSeconds, field, fontFamily, speed }} accent={accentColor} replyColor={replyColor} />
    </PosterFrame>
  );
};
