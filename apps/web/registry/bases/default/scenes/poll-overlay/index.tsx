import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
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
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type PollOption = {
  label: string;
  /** Raw tally. Shares are computed against the other options, not assumed. */
  votes: number;
};

export type PollOverlayProps = {
  question: string;
  /** Two to five options. */
  options: PollOption[];
  /** Small line above the question, e.g. "Audience poll". */
  badge?: string;
  /** Which edge the poll stands against. Portrait always uses the bottom. */
  align?: "left" | "right" | "center";
  /** Seconds before the blocks go back out of the frame. Omit to hold. */
  holdSeconds?: number;
  /** Line under the options, e.g. the vote count. Omit to hide it. */
  totalLabel?: string;
  /** Colour the leading option takes once the votes are in. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  block: 0,
  blockStagger: 0.07,
  blockFor: 0.5,
  /** Votes start coming in. */
  fill: 0.85,
  fillStagger: 0.22,
  fillFor: 0.8,
  winFor: 0.4,
  exitFor: 0.36,
} as const;

/** Share of the stack every option keeps however few votes it has, so its name still reads. */
const FLOOR = 0.13;

/** Shares of the vote, from even to final as each option's tally comes in. */
export function pollShares(votes: number[], counted: number[]): number[] {
  const total = votes.reduce((a, b) => a + b, 0);
  const even = 1 / Math.max(1, votes.length);
  const now = votes.map((vote, i) => even + ((total > 0 ? vote / total : even) - even) * counted[i]);
  const sum = now.reduce((a, b) => a + b, 0) || 1;
  return now.map((share) => share / sum);
}

type BodyProps = Required<Pick<PollOverlayProps, "question" | "align" | "accentColor" | "fontFamily" | "speed">> &
  Pick<PollOverlayProps, "badge" | "holdSeconds" | "totalLabel"> & { rows: PollOption[]; paper: string };

const PollBody: React.FC<BodyProps> = ({
  question,
  rows,
  badge,
  align,
  totalLabel,
  accentColor,
  paper,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const count = rows.length;
  const ink = inkOn(paper);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const width = portrait ? W : W * 0.46;
  const height = portrait ? H * 0.56 : H;
  const left = portrait || align === "left" ? 0 : align === "right" ? W - width : (W - width) / 2;
  const pad = short * 0.05;
  const inner = width - pad * 2;
  const small = short * 0.047;

  const headed = fitBlock({
    text: question,
    maxWidth: inner,
    maxHeight: height * (badge ? 0.2 : 0.25),
    maxSize: short * 0.13,
    maxLines: 4,
    lineHeight: 1,
    width: display,
  });
  const head = headed.lines.length * headed.size + (badge ? small * 1.5 : 0) + pad * 1.7;
  const foot = totalLabel ? small * 2.1 : 0;
  const stack = height - head - foot;

  const votes = rows.map((row) => Math.max(0, row.votes));
  const leader = votes.reduce((best, vote, i) => (vote > votes[best] ? i : best), 0);
  const counted = rows.map((_, i) =>
    enterProgress(t, T.fill + i * T.fillStagger, T.fillFor, EASING_SETTLE),
  );
  const done = T.fill + (count - 1) * T.fillStagger + T.fillFor;
  const win = enterProgress(t, done - 0.35, T.winFor, EASING_SETTLE);
  const tallOf = (share: number) => stack * (FLOOR + (1 - FLOOR * count) * share);
  const shares = pollShares(votes, counted);
  const final = pollShares(votes, rows.map(() => 1));
  const heights = shares.map(tallOf);

  // Names share one size. The number takes what its block and the name leave it.
  const names = rows.map((row, i) =>
    fitBlock({
      text: row.label,
      maxWidth: inner * 0.62,
      maxHeight: Math.min(tallOf(final[i]), tallOf(1 / count)) * 0.8,
      maxSize: short * 0.068,
      lineHeight: 1,
      width: display,
    }),
  );
  const nameSize = Math.min(...names.map((name) => name.size));
  const percentRoom = names.map(
    (name, i) =>
      (inner - Math.max(...name.lines.map(display)) * nameSize - pad * 0.6) /
      display(final[i] >= 0.995 ? "100%" : "00%"),
  );
  // One ratio of type to block for every option, so a bigger number is always a bigger share.
  const ratio = Math.min(0.8, ...percentRoom.map((room, i) => room / tallOf(final[i])));
  const percentSize = (i: number) => Math.min(heights[i] * ratio, percentRoom[i]);

  // Every block comes out of the edge the poll stands against, and goes back into it.
  const sideways = !portrait && align !== "center";
  const blocks = count + 1;
  const offset = (order: number) => {
    const out =
      1 -
      enterProgress(t, T.block + order * T.blockStagger, T.blockFor, EASING_SETTLE) +
      leaveProgress(t, holdSeconds, (blocks - order) * 0.04, T.exitFor);
    if (out <= 0) return undefined;
    return sideways
      ? `${out * (align === "right" ? 1 : -1) * width * 1.02}px 0`
      : `0 ${out * height * 1.02}px`;
  };

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", pointerEvents: "none", overflow: "hidden" }}>
      <div style={{ position: "absolute", left, width, bottom: 0, height, display: "flex", flexDirection: "column" }}>
        <div
          style={{
            height: head,
            flexShrink: 0,
            boxSizing: "border-box",
            padding: `${pad * 0.85}px ${pad}px 0`,
            background: paper,
            translate: offset(0),
          }}
        >
          {badge ? (
            <div style={{ height: small * 1.5, fontSize: small, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.025em" }}>
              {badge}
            </div>
          ) : null}
          <div style={{ fontSize: headed.size, fontWeight: 800, lineHeight: 1, letterSpacing: `${POSTER_TRACKING}em` }}>
            {headed.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>

        {rows.map((row, i) => {
          const tone = mixColor(paper, ink, 0.1 + 0.09 * i);
          const face = (background: string) => (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: `0 ${pad}px`,
                background,
                color: inkOn(background),
                fontSize: nameSize,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              <div>
                {names[i].lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              <div
                style={{
                  fontSize: percentSize(i),
                  fontVariantNumeric: "tabular-nums",
                  clipPath: `inset(${(1 - enterProgress(t, T.fill, 0.4)) * 100}% -5% -10%)`,
                }}
              >
                {Math.round(shares[i] * 100)}%
              </div>
            </div>
          );
          return (
            <div
              key={`${row.label}-${i}`}
              style={{ position: "relative", height: heights[i], flexShrink: 0, overflow: "hidden", translate: offset(i + 1), boxShadow: `0 1px 0 ${tone}` }}
            >
              {face(tone)}
              {i === leader && win > 0 && votes[leader] > 0 ? (
                <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - win) * 100}% 0 0)` }}>
                  {face(accentColor)}
                </div>
              ) : null}
            </div>
          );
        })}

        {totalLabel ? (
          <div
            style={{
              height: foot,
              flexShrink: 0,
              padding: `0 ${pad}px`,
              lineHeight: `${foot}px`,
              background: paper,
              fontSize: Math.min(small, inner / label(totalLabel)),
              fontWeight: 600,
              letterSpacing: "-0.025em",
              translate: offset(blocks),
            }}
          >
            {totalLabel}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The options fight for room. They start as equal blocks, and as the votes come
 * in each one pushes the others up or down, so a block's height, and the size of
 * the number in it, follow its share. Transparent: lay it over footage.
 */
export const PollOverlay: React.FC<PollOverlayProps> = ({
  options,
  align = "left",
  accentColor = POSTER.teal,
  fontFamily = POSTER_FONT,
  theme = "dark",
  speed = 1,
  ...rest
}) => (
  <PosterFrame background="transparent" fontFamily={fontFamily} speed={speed} blur={[]}>
    <PollBody
      {...rest}
      {...{ align, accentColor, fontFamily, speed }}
      rows={options.slice(0, 5)}
      paper={theme === "light" ? POSTER.paper : POSTER.ink}
    />
  </PosterFrame>
);
