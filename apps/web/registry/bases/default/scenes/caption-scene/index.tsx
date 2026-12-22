import type { Caption } from "@remotion/captions";
import { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { DEFAULT_CAPTION_PAGE_MS, groupCaptionsIntoPages } from "@/remotion/lib/caption-utils";
import {
  fitBlock,
  inkOn,
  placeWords,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type CaptionPlacement = "lower-third" | "center";

/**
 * How the caption sits on the footage:
 * - `outline`: bare words with a hard ink outline. Nothing behind them but the video.
 * - `boxed`: the page on a solid block, for very busy or low-contrast footage.
 */
export type CaptionSceneStyle = "outline" | "boxed";

export type CaptionSceneProps = {
  captions: Caption[];
  combineTokensWithinMilliseconds?: number;
  /** Colour of the slab behind the word being spoken. */
  activeColor?: string;
  /** Colour of the words. */
  inactiveColor?: string;
  /** Full-frame fill. Transparent by default, to lay over footage. */
  backgroundColor?: string;
  placement?: CaptionPlacement;
  style?: CaptionSceneStyle;
  /**
   * How long this scene plays. Pass the enclosing `Sequence`'s length when
   * nested: the transcript loops to fill it. Defaults to the composition.
   */
  durationInFrames?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
};

/** Seconds the slab takes to jump to the next word. */
const JUMP_FOR = 0.14;

type Page = ReturnType<typeof groupCaptionsIntoPages>[number];

/** The page on screen at `ms` and the index of the token being spoken in it. */
export function activeToken(pages: Page[], ms: number): { page: number; token: number } {
  const page = pages.reduce((found, p, i) => (ms >= p.startMs ? i : found), 0);
  const tokens = pages[page]?.tokens ?? [];
  const token = tokens.reduce((found, tk, i) => (ms >= tk.fromMs ? i : found), 0);
  return { page, token };
}

/** One entry per word, pointing at the token it came from. */
export function wordsOf(page: Page): { word: string; token: number }[] {
  return page.tokens.flatMap((tk, token) =>
    tk.text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ word, token })),
  );
}

type BodyProps = Required<Omit<CaptionSceneProps, "durationInFrames" | "backgroundColor">> & { total: number };

const CaptionBody: React.FC<BodyProps> = ({ captions, combineTokensWithinMilliseconds, activeColor, inactiveColor, placement, style, total, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const short = Math.min(W, H);
  const pages = useMemo(() => groupCaptionsIntoPages(captions, combineTokensWithinMilliseconds), [captions, combineTokensWithinMilliseconds]);
  if (pages.length === 0 || frame >= total) return null;
  const last = pages[pages.length - 1];
  const loopMs = Math.max(1, last.startMs + last.durationMs);
  // The transcript loops until the scene ends, so a short take never leaves it blank.
  const ms = ((frame / fps) * 1000) % loopMs;
  const { page: pageIndex, token } = activeToken(pages, ms);
  const page = pages[pageIndex];
  const words = wordsOf(page);
  if (words.length === 0) return null;

  const width = (s: string) => textEm(s, fontFamily);
  const center = placement === "center";
  const block = fitBlock({
    text: words.map((w) => w.word).join(" "),
    maxWidth: W * (center ? 0.8 : 0.86),
    maxHeight: short * (center ? 0.42 : 0.3),
    maxSize: short * (center ? 0.12 : 0.085),
    maxLines: 3,
    lineHeight: 1.12,
    width,
  });
  const placed = placeWords(block, 1.12, width);
  const ok = placed.length === words.length;
  const cx = W / 2;
  const blockH = block.lines.length * block.size * 1.12;
  const cy = center ? H / 2 : H - short * 0.1 - blockH / 2;

  const rect = (i: number) => {
    const at = ok ? placed[Math.max(0, Math.min(placed.length - 1, i))] : placed[0];
    const w = width(words[i]?.word ?? "") * block.size;
    return { x: cx + at.x, y: cy + at.y, w };
  };
  const tokenWords = (tk: number) => words.map((w, i) => (w.token === tk ? i : -1)).filter((i) => i >= 0);
  const span = (tk: number) => {
    const ids = tokenWords(tk);
    if (ids.length === 0) return rect(0);
    const first = rect(ids[0]);
    const lastRect = rect(ids[ids.length - 1]);
    return first.y === lastRect.y ? { x: first.x, y: first.y, w: lastRect.x + lastRect.w - first.x } : first;
  };
  const from = span(Math.max(0, token - 1));
  const to = span(token);
  const jumpAt = (page.tokens[token]?.fromMs ?? page.startMs) / 1000;
  const jump = token === 0 ? 1 : enterProgress(ms / 1000, jumpAt, JUMP_FOR, EASING_SETTLE);
  const padX = block.size * 0.12;
  const slab = {
    x: interpolate(jump, [0, 1], [from.x, to.x]) - padX,
    y: interpolate(jump, [0, 1], [from.y, to.y]) + block.size * 0.04,
    w: interpolate(jump, [0, 1], [from.w, to.w]) + padX * 2,
    h: block.size * 1.1,
  };
  const pageIn = enterProgress(ms / 1000, page.startMs / 1000, 0.2, EASING_SETTLE);
  const outline = style === "outline" ? Math.max(2, block.size * 0.09) : 0;
  const boxPad = block.size * 0.35;

  return (
    <AbsoluteFill style={{ fontFamily, pointerEvents: "none", scale: `${drift(frame, fps, 0.006)}`, transformOrigin: `50% ${(cy / H) * 100}%` }}>
      {style === "boxed" ? (
        <div style={{ position: "absolute", left: cx - Math.max(...block.lines.map(width)) * block.size / 2 - boxPad, top: cy - blockH / 2 - boxPad * 0.6, width: Math.max(...block.lines.map(width)) * block.size + boxPad * 2, height: blockH + boxPad * 1.2, background: POSTER.ink }} />
      ) : null}
      <div style={{ position: "absolute", left: slab.x, top: slab.y, width: slab.w, height: slab.h, background: activeColor, scale: `1 ${pageIn}` }} />
      {words.map((w, i) => {
        const r = rect(i);
        const onSlab = w.token === token && jump > 0.5;
        return (
          <div
            key={`${pageIndex}-${i}`}
            style={{
              position: "absolute",
              left: r.x,
              top: r.y,
              fontSize: block.size,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: `${POSTER_TRACKING}em`,
              whiteSpace: "nowrap",
              color: onSlab ? inkOn(activeColor) : inactiveColor,
              WebkitTextStroke: onSlab || !outline ? undefined : `${outline}px ${POSTER.ink}`,
              paintOrder: "stroke fill",
              translate: `0 ${(1 - pageIn) * block.size * 0.25}px`,
            }}
          >
            {w.word}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Captions as big display words with a slab of colour behind the one being
 * spoken. The slab jumps from word to word with the voice instead of the
 * words lighting up, and each page cuts in as the speaker reaches it.
 * Transparent, so lay it over the footage; the transcript loops to fill the scene.
 */
export const CaptionScene: React.FC<CaptionSceneProps> = ({
  captions,
  combineTokensWithinMilliseconds = DEFAULT_CAPTION_PAGE_MS,
  activeColor = POSTER.gold,
  inactiveColor = POSTER.paper,
  backgroundColor = "transparent",
  placement = "lower-third",
  style = "outline",
  durationInFrames,
  fontFamily = POSTER_FONT,
}) => {
  const config = useVideoConfig();
  const total = durationInFrames ?? config.durationInFrames;
  return (
    <PosterFrame background={backgroundColor} fontFamily={fontFamily} blur={[]}>
      <CaptionBody {...{ captions, combineTokensWithinMilliseconds, activeColor, inactiveColor, placement, style, total, fontFamily }} />
    </PosterFrame>
  );
};
