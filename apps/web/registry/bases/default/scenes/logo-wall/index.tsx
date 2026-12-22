import type { CSSProperties } from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  mixColor,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { enterProgress } from "@/remotion/lib/timing";

export type WallLogo = {
  /** Wordmark text. Keep it short: a long name makes every letter on the board smaller. */
  name: string;
  /** Colour the tile floods to once its name has landed. Falls back to the palette. */
  color?: string;
};

export type LogoWallProps = {
  logos?: WallLogo[];
  /** Line above the wall. Omit to drop it. */
  eyebrow?: string;
  /** Heading above the wall. Omit to drop it. */
  title?: string;
  /** Tiles per row in landscape. Portrait uses one. Every letter is a cell, so fewer is larger. */
  columns?: number;
  /** Second the first tile starts flipping. */
  startAtSeconds?: number;
  /** Seconds between the letters of one name starting to flip. */
  arriveStaggerSeconds?: number;
  /**
   * Seconds between diagonals of the wall. Tiles on one diagonal flip together,
   * so the board fills as one wave at any width.
   */
  staggerSeconds?: number;
  /** How long a tile takes to flood with its colour. */
  warmSeconds?: number;
  /**
   * Seconds before every letter flips back to blank. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Colour of tiles whose logo has none. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the wall sits on gold. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_LOGOS: WallLogo[] = [
  { name: "Northstar", color: POSTER.red },
  { name: "Halcyon", color: POSTER.teal },
  { name: "Fernweh", color: POSTER.paper },
  { name: "Orbital", color: POSTER.gold },
  { name: "Lumen", color: POSTER.teal },
  { name: "Tidewater", color: POSTER.paper },
  { name: "Kestrel", color: POSTER.red },
  { name: "Marrow", color: POSTER.gold },
];

/** Seconds one flap takes to fall. */
const FLIP = 0.075;
const SHUFFLE = "ABCDEFGHJKLMNOPRSTUVWXYZ0123456789";

/** The characters one cell shows on its way to `target`: blank, a few at random, then the letter. */
export function flapSequence(target: string, seed: string): string[] {
  const count = 2 + Math.floor(random(`${seed}-count`) * 4);
  const shuffled = Array.from(
    { length: count },
    (_, i) => SHUFFLE[Math.floor(random(`${seed}-${i}`) * SHUFFLE.length)],
  );
  return target === " " ? [" "] : [" ", ...shuffled, target];
}

/** Which character is showing, which is coming, and how far the flap has fallen. */
export function flapAt(sequence: string[], start: number, t: number) {
  const steps = (t - start) / FLIP;
  const last = sequence.length - 1;
  if (steps <= 0) return { current: sequence[0], next: sequence[0], fall: 0 };
  if (steps >= last) return { current: sequence[last], next: sequence[last], fall: 0 };
  const index = Math.floor(steps);
  return { current: sequence[index], next: sequence[index + 1], fall: steps - index };
}

type BodyProps = Required<
  Pick<
    LogoWallProps,
    | "logos"
    | "columns"
    | "startAtSeconds"
    | "arriveStaggerSeconds"
    | "staggerSeconds"
    | "warmSeconds"
    | "accentColor"
    | "fontFamily"
    | "speed"
  >
> &
  Pick<LogoWallProps, "eyebrow" | "title" | "holdSeconds"> & { field: string; ground: string };

const WallBody: React.FC<BodyProps> = ({
  logos,
  eyebrow,
  title,
  columns,
  startAtSeconds,
  arriveStaggerSeconds,
  staggerSeconds,
  warmSeconds,
  accentColor,
  field,
  ground,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const ink = inkOn(ground);
  const cols = Math.max(1, Math.min(logos.length, portrait ? 1 : columns));
  const rows = Math.max(1, Math.ceil(logos.length / cols));

  const pad = short * 0.05;
  const small = short * 0.048;
  const heading = fitBlock({
    text: title ?? "",
    maxWidth: W - pad * 2,
    maxHeight: H * 0.13,
    maxSize: short * 0.13,
    lineHeight: 1,
    width: (text) => textEm(text, fontFamily),
  });
  const head =
    (title ? heading.lines.length * heading.size : 0) + (eyebrow ? small * 1.4 : 0) + (title || eyebrow ? pad * 1.4 : 0);
  const gap = short * 0.008;
  const tileW = (W - gap * (cols + 1)) / cols;
  const tileH = (H - head - gap * (rows + 1)) / rows;

  // One cell per letter of the longest name, so every tile is the same board.
  const slots = Math.max(...logos.map((logo) => logo.name.length), 1);
  const cellGap = Math.max(1, tileW * 0.004);
  const cellW = Math.min((tileW * 0.92) / slots - cellGap, tileH * 0.62);
  const cellH = Math.min(tileH * 0.7, cellW * 1.45);
  const size = Math.min(cellH * 0.78, (cellW * 0.96) / Math.max(0.6, textEm("M", fontFamily, 800, 0)));
  const board = mixColor(POSTER.ink, POSTER.paper, 0.07);
  const leave = holdSeconds === undefined ? Infinity : holdSeconds;
  const shown = enterProgress(t, 0, 0.4) * (1 - leaveProgress(t, holdSeconds, 0.3, 0.3));
  const palette = [POSTER.red, POSTER.teal, POSTER.paper, accentColor];

  const half = (char: string, top: boolean, background: string, color: string, extra?: CSSProperties) => (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: top ? 0 : cellH / 2,
        width: cellW,
        height: cellH / 2,
        overflow: "hidden",
        background,
        ...extra,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: top ? 0 : -cellH / 2,
          width: cellW,
          height: cellH,
          lineHeight: `${cellH}px`,
          textAlign: "center",
          color,
        }}
      >
        {char}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, whiteSpace: "nowrap", overflow: "hidden" }}>
      {title || eyebrow ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: pad * 0.7,
            clipPath: `inset(0 ${(1 - shown) * 100}% -20% 0)`,
          }}
        >
          {eyebrow ? (
            <div style={{ height: small * 1.4, fontSize: small, fontWeight: 600, letterSpacing: "-0.025em" }}>
              {eyebrow}
            </div>
          ) : null}
          {title ? (
            <div
              style={{
                fontSize: heading.size,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {heading.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {logos.map((logo, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const begins = startAtSeconds + (row + col) * staggerSeconds;
        const padded = logo.name.padEnd(slots, " ").slice(0, slots);
        const offset = Math.floor((slots - logo.name.length) / 2);
        const letters = (" ".repeat(offset) + padded).slice(0, slots).split("");
        const landed =
          begins +
          Math.max(
            0,
            ...letters.map(
              (char, j) => j * arriveStaggerSeconds + (flapSequence(char, `${logo.name}-${i}-${j}`).length - 1) * FLIP,
            ),
          );
        const tone = logo.color ?? palette[i % palette.length];
        const away = leave + (row + col) * 0.05;
        const flood = enterProgress(t, landed, warmSeconds) * (1 - (holdSeconds === undefined ? 0 : enterProgress(t, away, warmSeconds * 0.6)));
        const lit = flood > 0.5;
        const tile = mixColor(board, tone, lit ? 1 : 0);
        const cell = lit ? mixColor(tone, POSTER.ink, 0.12) : mixColor(board, POSTER.paper, 0.06);
        const letter = lit ? inkOn(tone) : POSTER.paper;

        return (
          <div
            key={`${logo.name}-${i}`}
            style={{
              position: "absolute",
              left: gap + col * (tileW + gap),
              top: head + gap + row * (tileH + gap),
              width: tileW,
              height: tileH,
              background: board,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: cellGap,
              fontSize: size,
              fontWeight: 800,
            }}
          >
            {/* The colour falls from the top like one more flap. */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: tone,
                clipPath: `inset(0 0 ${(1 - flood) * 100}% 0)`,
              }}
            />
            {letters.map((char, j) => {
              const going = t >= away + j * arriveStaggerSeconds * 0.5;
              const { current, next, fall } = going
                ? flapAt([char, " "], away + j * arriveStaggerSeconds * 0.5, t)
                : flapAt(flapSequence(char, `${logo.name}-${i}-${j}`), begins + j * arriveStaggerSeconds, t);
              const perspective = `perspective(${cellH * 4}px)`;
              return (
                <div key={j} style={{ position: "relative", width: cellW, height: cellH, flexShrink: 0 }}>
                  {half(next, true, cell, letter)}
                  {half(current, false, cell, letter)}
                  {fall > 0 && fall < 0.5
                    ? half(current, true, cell, letter, {
                        transformOrigin: "center bottom",
                        transform: `${perspective} rotateX(${-fall * 180}deg)`,
                        filter: `brightness(${1 - fall * 0.5})`,
                      })
                    : null}
                  {fall >= 0.5
                    ? half(next, false, cell, letter, {
                        transformOrigin: "center top",
                        transform: `${perspective} rotateX(${(1 - fall) * 180}deg)`,
                        filter: `brightness(${0.75 + fall * 0.25})`,
                      })
                    : null}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: cellH / 2 - Math.max(1, cellH * 0.012),
                      width: cellW,
                      height: Math.max(1, cellH * 0.024),
                      background: tile,
                    }}
                  />
                </div>
              );
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A split-flap board. Every name clatters through a few letters on its way in,
 * in a wave across the wall, and each tile floods with its brand colour once
 * its name has landed. At the end the letters flip back to blank.
 */
export const LogoWall: React.FC<LogoWallProps> = ({
  logos = DEFAULT_LOGOS,
  eyebrow = "Trusted by",
  title = "Teams shipping with RemotionUI",
  columns = 2,
  startAtSeconds = 0.4,
  arriveStaggerSeconds = 0.035,
  staggerSeconds = 0.16,
  warmSeconds = 0.3,
  accentColor = POSTER.gold,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.gold);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <WallBody
        {...{ logos, eyebrow, title, columns, startAtSeconds, arriveStaggerSeconds, staggerSeconds, warmSeconds }}
        {...{ accentColor, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
