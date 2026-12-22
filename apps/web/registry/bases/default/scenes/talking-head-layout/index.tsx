import { Video } from "@remotion/media";
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { getMediaObjectFitStyle, isVideoSource, type MediaFit } from "@/remotion/lib/media-utils";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";
import { WaveformLine } from "@/remotion/primitives/waveform-line";

export type TalkingHeadLayoutProps = {
  /** Speaker media, image or video. Falls back to a plain panel. */
  mediaSrc?: string;
  /** Voice track the waveform is drawn from. Omit to hide the waveform. */
  audioSrc?: string;
  fit?: MediaFit;
  /** Short line above the name: a role or a handle. */
  eyebrow?: string;
  /** Who is speaking, or what they are saying. */
  title?: string;
  /** Second line under the name. */
  subtitle?: string;
  /** Spoken lines. They play one at a time, word by word, under the name. */
  captions?: string[];
  /** Seconds per caption word. */
  wordSeconds?: number;
  /** Eyebrow and waveform colour, where it reads. */
  accentColor?: string;
  /** Field colour beside the speaker. Defaults to paper or ink from `theme`. */
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Seconds before the text slides back behind the panel and the panel leaves. Omit to hold. */
  holdSeconds?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const PANEL_FOR = 0.6;
const TEXT_AT = 0.42;
const EXIT_FOR = 0.45;
const LINE_REST = 0.7;

/** The caption line being spoken at `t` and how many of its words are out. */
export function captionAt(captions: string[], t: number, start: number, wordSeconds: number): { line: number; words: number } {
  if (captions.length === 0 || t < start) return { line: -1, words: 0 };
  const lengths = captions.map((c) => c.trim().split(/\s+/).filter(Boolean).length);
  const slots = lengths.map((n) => n * wordSeconds + LINE_REST);
  const cycle = slots.reduce((a, b) => a + b, 0);
  let left = (t - start) % Math.max(0.01, cycle);
  for (let line = 0; line < captions.length; line++) {
    if (left < slots[line]) return { line, words: Math.min(lengths[line], Math.floor(left / wordSeconds) + 1) };
    left -= slots[line];
  }
  return { line: captions.length - 1, words: lengths[lengths.length - 1] };
}

type BodyProps = Required<Pick<TalkingHeadLayoutProps, "fit" | "captions" | "wordSeconds" | "fontFamily" | "speed">> &
  Pick<TalkingHeadLayoutProps, "mediaSrc" | "audioSrc" | "eyebrow" | "title" | "subtitle" | "holdSeconds"> & { field: string; accent: string };

const HeadBody: React.FC<BodyProps> = ({ mediaSrc, audioSrc, fit, eyebrow, title, subtitle, captions, wordSeconds, holdSeconds, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const label = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.07;
  const hasText = Boolean(eyebrow || title || subtitle || captions.length);

  // The panel: right of the frame in landscape, the top in portrait, bleeding off its edges.
  const panel = portrait
    ? { w: W, h: hasText ? H * 0.56 : H }
    : { w: hasText ? W * 0.54 : W, h: H };
  const arrive = enterProgress(t, 0, PANEL_FOR, EASING_SETTLE) - leaveProgress(t, holdSeconds, EXIT_FOR * 0.5, EXIT_FOR);
  const offset = (1 - arrive) * (portrait ? panel.h : panel.w);
  const panelX = portrait ? 0 : W - panel.w + offset;
  const panelY = portrait ? -offset : 0;

  const col = portrait
    ? { x: pad, y: panel.h + pad * 0.8, w: W - pad * 2, h: H - panel.h - pad * 1.6 }
    : { x: pad, y: pad, w: W - panel.w - pad * 2, h: H - pad * 2 };
  const eye = eyebrow ? fitBlock({ text: eyebrow, maxWidth: col.w, maxHeight: short * 0.06, maxSize: short * 0.048, maxLines: 1, width: label }) : undefined;
  const head = title ? fitBlock({ text: title, maxWidth: col.w, maxHeight: col.h * 0.36, maxSize: short * 0.12, maxLines: 3, width: display }) : undefined;
  const sub = subtitle ? fitBlock({ text: subtitle, maxWidth: col.w, maxHeight: short * 0.12, maxSize: short * 0.05, maxLines: 2, lineHeight: 1.2, width: label }) : undefined;
  // Every caption line gets one shared size, so the longest does not shrink the rest.
  const capFits = captions.map((c) => fitBlock({ text: c, maxWidth: col.w, maxHeight: col.h * 0.3, maxSize: short * 0.072, maxLines: 4, lineHeight: 1.15, width: display }));
  const capSize = capFits.length ? Math.max(short * 0.045, Math.min(...capFits.map((f) => f.size))) : 0;
  const spoken = captionAt(captions, t, TEXT_AT + 0.7, wordSeconds);

  // Text slides out from behind the panel's edge, line by line.
  const out = (i: number) => enterProgress(t, TEXT_AT + i * 0.08, 0.55, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, -0.05 + i * 0.03, EXIT_FOR * 0.7));
  const slide = (p: number) => (portrait ? `0 ${-(1 - p) * col.h * 0.6}px` : `${(1 - p) * col.w}px 0`);
  const media = { ...getMediaObjectFitStyle(fit), scale: `${drift(frame, fps, 0.014) * 1.04}`, translate: portrait ? `0 ${offset * 0.4}px` : `${-offset * 0.4}px 0` };
  const tint = readableOn(field, accent, POSTER.red);

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap" }}>
      {hasText ? (
        <div style={{ position: "absolute", left: col.x, top: col.y, width: col.w, height: col.h, display: "flex", flexDirection: "column", justifyContent: portrait ? "flex-start" : "center", gap: short * 0.018, overflow: "hidden" }}>
          {eye ? <div style={{ translate: slide(out(0)), fontSize: eye.size, fontWeight: 600, lineHeight: 1.3, color: tint, letterSpacing: "-0.02em" }}>{eye.lines[0]}</div> : null}
          {head ? (
            <div style={{ translate: slide(out(1)), fontSize: head.size, fontWeight: 800, lineHeight: 1.0, letterSpacing: `${POSTER_TRACKING}em` }}>
              {head.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {sub ? (
            <div style={{ translate: slide(out(2)), fontSize: sub.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {sub.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {spoken.line >= 0 ? (
            <div style={{ translate: slide(out(3)), marginTop: short * 0.03, fontSize: capSize, fontWeight: 800, lineHeight: 1.15, letterSpacing: `${POSTER_TRACKING}em`, minHeight: capSize * 1.15 * 2 }}>
              {/* Words appear as they are said; the line breaks are those of the whole line. */}
              {(() => {
                const fit = fitBlock({ text: captions[spoken.line], maxWidth: col.w, maxHeight: col.h, maxSize: capSize, maxLines: 4, lineHeight: 1.15, width: display });
                let left = spoken.words;
                return fit.lines.map((line) => {
                  const words = line.split(" ");
                  const shown = words.slice(0, Math.max(0, left));
                  left -= words.length;
                  return <div key={line}>{shown.join(" ") || "\u00a0"}</div>;
                });
              })()}
            </div>
          ) : null}
          {audioSrc ? (
            <div style={{ translate: slide(out(4)), marginTop: short * 0.02 }}>
              <WaveformLine src={audioSrc} width={col.w} height={short * 0.07} strokeColor={tint} mutedStrokeColor={mixColor(tint, field, 0.7)} showBaseline={false} />
            </div>
          ) : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", left: panelX, top: panelY, width: panel.w, height: panel.h, overflow: "hidden", background: mixColor(field, ink, 0.85) }}>
        {mediaSrc ? (
          isVideoSource(mediaSrc) ? (
            <Video src={mediaSrc} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={media} />
          ) : (
            <Img src={mediaSrc} style={media} />
          )
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The frame a speaking clip is cut into. The speaker's panel slides in from
 * the edge and the name slides out from behind it, line by line; the spoken
 * lines then play under the name word by word, with the waveform beneath.
 * With `holdSeconds` the text slides back behind the panel and the panel leaves.
 */
export const TalkingHeadLayout: React.FC<TalkingHeadLayoutProps> = ({
  mediaSrc,
  audioSrc,
  fit = "cover",
  eyebrow,
  title,
  subtitle,
  captions = [],
  wordSeconds = 0.32,
  accentColor = POSTER.red,
  backgroundColor,
  theme = "light",
  holdSeconds,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[[0, PANEL_FOR * 0.6]]}>
      <HeadBody {...{ mediaSrc, audioSrc, fit, eyebrow, title, subtitle, captions, wordSeconds, holdSeconds, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};

