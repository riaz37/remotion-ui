import { loadFont } from "@remotion/google-fonts/BricolageGrotesque";
import { measureText } from "@remotion/layout-utils";
import type { ReactNode } from "react";
import {
  AbsoluteFill,
  interpolateColors,
  useRemotionEnvironment,
  useVideoConfig,
} from "remotion";
import { MotionBlur } from "@/remotion/primitives/motion-blur";
import { useFontReady } from "./font-ready";
import { EASING_CUT_OUT, enterProgress } from "./timing";

const display = loadFont("normal", { weights: ["600", "800"], subsets: ["latin"] });

/** Default display face. Every poster scene takes a `fontFamily` to replace it. */
export const POSTER_FONT = display.fontFamily;

/** Flat, full-bleed colours. One of them owns the frame at a time. */
export const POSTER = {
  paper: "#F2F0EA",
  ink: "#0B0B0A",
  red: "#E04A16",
  teal: "#35D3B5",
  gold: "#EFB24A",
} as const;

/** Tracking for display sizes, in em. `textEm` measures with the same value. */
export const POSTER_TRACKING = -0.045;

/** Blend of two colours in any CSS format Remotion can read. */
export function mixColor(from: string, to: string, amount: number): string {
  return interpolateColors(amount, [0, 1], [from, to]);
}

function channelsOf(color: string): number[] {
  return (mixColor(color, color, 0).match(/[\d.]+/g) ?? []).map(Number);
}

/** False for `transparent` and anything else that lets the layer below through. */
export function isOpaque(color: string): boolean {
  return (channelsOf(color)[3] ?? 1) >= 1;
}

/**
 * The colour to choose ink against. A see-through background has none of its
 * own, so the theme says what it is lying on: dark unless told otherwise.
 */
export function groundOf(background: string, theme?: "dark" | "light"): string {
  if (isOpaque(background)) return background;
  return theme === "light" ? POSTER.paper : POSTER.ink;
}

/** Exit progress, 0 to 1. Always 0 for a scene that holds to its last frame. */
export function leaveProgress(
  t: number,
  holdSeconds: number | undefined,
  delay = 0,
  seconds = 0.4,
): number {
  return holdSeconds === undefined
    ? 0
    : enterProgress(t, holdSeconds + delay, seconds, EASING_CUT_OUT);
}

function luminance(color: string): number {
  const [r = 0, g = 0, b = 0] = channelsOf(color).slice(0, 3).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Ink or paper, whichever reads better on `background`. */
export function inkOn(background: string): string {
  return contrast(POSTER.ink, background) >= contrast(POSTER.paper, background)
    ? POSTER.ink
    : POSTER.paper;
}

/** The first candidate with enough contrast for display type, else `inkOn`. */
export function readableOn(background: string, ...candidates: string[]): string {
  return candidates.find((color) => contrast(color, background) >= 3) ?? inkOn(background);
}

/** Width of `text` in em. Call it only inside `PosterFrame`, once the font is in. */
export function textEm(
  text: string,
  fontFamily: string,
  fontWeight = 800,
  tracking = POSTER_TRACKING,
): number {
  if (!text) return 0;
  return (
    measureText({
      text,
      fontFamily,
      fontSize: 100,
      fontWeight,
      letterSpacing: `${tracking * 100}px`,
    }).width / 100
  );
}

function wrapAt(words: string[], limit: number, width: (text: string) => number): string[] {
  return words.reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    // A piece cut after a hyphen joins the next one without a space.
    const joined = last?.endsWith("-") ? `${last}${word}` : `${last} ${word}`;
    return last !== undefined && width(joined) <= limit
      ? [...lines.slice(0, -1), joined]
      : [...lines, word];
  }, []);
}

/** Words, with long hyphenated ones cut after each hyphen so they can break there. */
function breakable(text: string): string[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => (word.length > 10 ? word.split(/(?<=[^-]-)(?=[^-])/) : [word]));
}

/** Splits `text` into at most `count` lines of similar width. */
export function balanceLines(
  text: string,
  count: number,
  width: (text: string) => number,
): string[] {
  const words = breakable(text);
  if (words.length === 0) return [];
  const full = width(text.trim().split(/\s+/).join(" "));
  let limit = Math.max(full / Math.max(1, count), ...words.map(width));
  let lines = wrapAt(words, limit, width);
  while (lines.length > count && limit < full) {
    limit = Math.min(full, limit * 1.03);
    lines = wrapAt(words, limit, width);
  }
  return lines;
}

/** Breaks and sizes a block of type so it is as large as its box allows. */
export function fitBlock({
  text,
  maxWidth,
  maxHeight,
  maxSize,
  maxLines = 2,
  lineHeight = 1.05,
  width,
}: {
  text: string;
  maxWidth: number;
  maxHeight: number;
  maxSize: number;
  maxLines?: number;
  lineHeight?: number;
  /** Width of a string in em. */
  width: (text: string) => number;
}): { lines: string[]; size: number } {
  return Array.from({ length: maxLines }, (_, index) => balanceLines(text, index + 1, width))
    .map((lines) => ({
      lines,
      size: Math.min(
        maxSize,
        maxWidth / Math.max(0.01, ...lines.map(width)),
        maxHeight / (Math.max(1, lines.length) * lineHeight),
      ),
    }))
    // An extra line has to earn its place with clearly larger type.
    .reduce((best, next) => (next.size > best.size * 1.08 ? next : best));
}

/** Where a word sits: its left edge and the top of its line, in pixels. */
export type PlacedWord = { x: number; y: number };

/**
 * A block of lines as separate words, so a block can move from one set of
 * breaks to another. The origin is the middle of the block, or with `left` the
 * middle of its left edge.
 */
export function placeWords(
  { lines, size }: { lines: string[]; size: number },
  lineHeight: number,
  width: (text: string) => number,
  align: "left" | "center" = "center",
): PlacedWord[] {
  return lines.flatMap((line, row) => {
    const words = line.split(" ");
    return words.map((word, i) => ({
      x:
        (width(words.slice(0, i + 1).join(" ")) -
          width(word) -
          (align === "center" ? width(line) / 2 : 0)) *
        size,
      y: (row - lines.length / 2) * lineHeight * size,
    }));
  });
}

export type PosterFrameProps = {
  /** A see-through background works too, without the blur. */
  background: string;
  fontFamily: string;
  /** `[from, to]` in scene seconds: the fast moments that get motion blur. */
  blur: readonly (readonly [number, number])[];
  speed?: number;
  /** Must read `useCurrentFrame()` itself, or nothing blurs. */
  children: ReactNode;
};

/**
 * A flat field that waits for the display face, then draws the scene with
 * motion blur on its fast moments. The blur draws each frame 16 times, so it
 * is for renders only: the Player and the Studio show the same motion without it.
 */
export const PosterFrame: React.FC<PosterFrameProps> = ({
  background,
  fontFamily,
  blur,
  speed = 1,
  children,
}) => {
  const { fps } = useVideoConfig();
  const { isRendering } = useRemotionEnvironment();
  const ready = useFontReady(
    fontFamily,
    800,
    fontFamily === POSTER_FONT ? display.waitUntilDone : undefined,
  );

  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      {ready ? (
        <MotionBlur
          background={background}
          samples={isRendering && isOpaque(background) ? 16 : 1}
          windows={blur.map(([from, to]) => [(from * fps) / speed, (to * fps) / speed] as const)}
        >
          {children}
        </MotionBlur>
      ) : null}
    </AbsoluteFill>
  );
};
