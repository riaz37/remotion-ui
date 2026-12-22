import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type ScorebugTeam = {
  /** Three-letter broadcast abbreviation. */
  abbr: string;
  score: number;
  /** Team colour. It floods the bug when the team scores. */
  color?: string;
  /** Marks the side in possession. */
  possession?: boolean;
};

export type ScoreChange = {
  /** Which side scores. */
  side: "home" | "away";
  /** Seconds into the scene. */
  atSeconds: number;
  /** Points added. */
  points: number;
};

export type SportsScorebugProps = {
  home: ScorebugTeam;
  away: ScorebugTeam;
  /** Period, e.g. "Q3" or "2nd". */
  period?: string;
  /** Game clock at the top of the scene, in seconds. Counts down. */
  clockSeconds?: number;
  /** Scores that land mid-scene. */
  changes?: ScoreChange[];
  /** Which edge the bug sits against, at the top of the frame. */
  align?: "left" | "center" | "right";
  /** Colour of the clock block. */
  accentColor?: string;
  /** Ink or paper score blocks. */
  theme?: "dark" | "light";
  /** Seconds before the bug folds back behind its clock. Omit to hold. */
  holdSeconds?: number;
  /** Size multiplier. At 1 the bug is 8% of the short edge tall. */
  scale?: number;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Seconds a score floods the bug: in, held, out. */
const FLOOD = { in: 0.22, hold: 0.55, out: 0.3 } as const;

export const formatClock = (seconds: number) => {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

/** A team's score at second `t`: it moves once the flood covers the bug. */
export function scoreAt(base: number, side: "home" | "away", changes: ScoreChange[], t: number): number {
  return changes
    .filter((change) => change.side === side && t >= change.atSeconds + FLOOD.in)
    .reduce((sum, change) => sum + change.points, base);
}

type BodyProps = Required<
  Pick<SportsScorebugProps, "home" | "away" | "period" | "clockSeconds" | "changes" | "align" | "accentColor" | "scale" | "fontFamily" | "speed">
> &
  Pick<SportsScorebugProps, "holdSeconds"> & { block: string };

const BugBody: React.FC<BodyProps> = ({
  home,
  away,
  period,
  clockSeconds,
  changes,
  align,
  accentColor,
  block,
  scale,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const display = (text: string) => textEm(text, fontFamily);

  const teams = [
    { side: "away" as const, team: away, fallback: POSTER.red },
    { side: "home" as const, team: home, fallback: POSTER.teal },
  ];
  // Laid out at a unit height, then scaled to fit the frame.
  const layout = (h: number) => {
    const abbrW = h * 0.35 + Math.max(...teams.map(({ team }) => display(team.abbr))) * h * 0.52 + h * 0.3;
    const scoreW = h * 0.3 + display("000") * h * 0.62;
    const clockW = h * 0.5 + display(`${period} 00:00`) * h * 0.46;
    return abbrW * 2 + scoreW * 2 + clockW;
  };
  const margin = short * 0.05;
  const h = Math.min(short * 0.08 * scale, (W - margin * 2) / layout(1));
  const abbrW = h * 0.35 + Math.max(...teams.map(({ team }) => display(team.abbr))) * h * 0.52 + h * 0.3;
  const scoreW = h * 0.3 + display("000") * h * 0.62;
  const clock = `${period} ${formatClock(clockSeconds - Math.max(0, t - 0.6))}`;
  const clockW = h * 0.5 + display(`${period} 00:00`) * h * 0.46;
  const blocks = [abbrW, scoreW, abbrW, scoreW, clockW];
  const total = blocks.reduce((a, b) => a + b, 0);
  const left = align === "left" ? margin : align === "right" ? W - margin - total : (W - total) / 2;
  const lefts = blocks.map((_, i) => blocks.slice(0, i).reduce((a, b) => a + b, 0));

  // Blocks unfold out of the clock, nearest first, and fold back into it.
  const clockIn = enterProgress(t, 0.05, 0.35, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.45, 0.25));
  const out = (i: number) =>
    enterProgress(t, 0.25 + (3 - i) * 0.07, 0.45, EASING_SETTLE) *
    (1 - leaveProgress(t, holdSeconds, i * 0.06, 0.35));
  const shift = (i: number) => (1 - out(i)) * (lefts[4] - lefts[i]);

  const flood = changes
    .map((change) => {
      const local = t - change.atSeconds;
      const amount =
        enterProgress(local, 0, FLOOD.in, EASING_CUT_OUT) *
        (1 - enterProgress(local, FLOOD.in + FLOOD.hold, FLOOD.out, EASING_SETTLE));
      return { change, amount };
    })
    .find(({ amount }) => amount > 0);

  const cell = (width: number, background: string, content: React.ReactNode, i: number) => (
    <div
      key={i}
      style={{
        position: "absolute",
        left: lefts[i] + shift(i),
        width: width + 0.5,
        height: h,
        background,
        color: inkOn(background),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: i === 4 ? 2 : 1,
        opacity: i === 4 ? 1 : Math.min(1, out(i) * 4),
      }}
    >
      {content}
    </div>
  );

  return (
    <AbsoluteFill style={{ fontFamily, whiteSpace: "nowrap", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left,
          top: margin,
          width: total,
          height: h,
          fontWeight: 800,
          letterSpacing: `${POSTER_TRACKING}em`,
        }}
      >
        {teams.flatMap(({ side, team, fallback }, n) => {
          const color = team.color ?? fallback;
          return [
            cell(
              abbrW,
              color,
              <span style={{ fontSize: h * 0.52, display: "flex", alignItems: "center", gap: h * 0.12 }}>
                {team.abbr}
                {team.possession ? (
                  <svg width={h * 0.2} height={h * 0.2} viewBox="0 0 10 10">
                    <path d="M0 0L10 5L0 10Z" fill={inkOn(color)} />
                  </svg>
                ) : null}
              </span>,
              n * 2,
            ),
            cell(
              scoreW,
              block,
              <span style={{ fontSize: h * 0.62, fontVariantNumeric: "tabular-nums" }}>
                {scoreAt(team.score, side, changes, t)}
              </span>,
              n * 2 + 1,
            ),
          ];
        })}
        <div
          style={{
            position: "absolute",
            left: lefts[4],
            width: clockW,
            height: h,
            zIndex: 2,
            background: accentColor,
            color: inkOn(accentColor),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: h * 0.46,
            fontVariantNumeric: "tabular-nums",
            transformOrigin: "right center",
            scale: `${clockIn} 1`,
          }}
        >
          {clock}
        </div>

        {flood ? (
          (() => {
            const scorer = flood.change.side === "away" ? 0 : 1;
            const { team, fallback } = teams[scorer];
            const color = team.color ?? fallback;
            const from = lefts[scorer * 2];
            const to = 0;
            const reach = total;
            return (
              <div
                style={{
                  position: "absolute",
                  left: from + (to - from) * flood.amount,
                  width: abbrW + (reach - abbrW) * flood.amount,
                  height: h,
                  zIndex: 3,
                  background: color,
                  color: inkOn(color),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: h * 0.3,
                  fontSize: h * 0.62,
                  overflow: "hidden",
                }}
              >
                <span style={{ opacity: flood.amount }}>{team.abbr}</span>
                <span style={{ opacity: flood.amount }}>+{flood.change.points}</span>
              </div>
            );
          })()
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Broadcast score furniture in solid blocks. The teams unfold out of the
 * clock, the clock runs down, and a score floods the whole bug in the scoring
 * team's colour before the number moves.
 */
export const SportsScorebug: React.FC<SportsScorebugProps> = ({
  period = "Q3",
  clockSeconds = 154,
  changes = [],
  align = "center",
  accentColor = POSTER.gold,
  theme = "dark",
  scale = 1,
  fontFamily = POSTER_FONT,
  speed = 1,
  ...rest
}) => (
  <PosterFrame background="transparent" fontFamily={fontFamily} speed={speed} blur={[]}>
    <BugBody
      {...rest}
      {...{ period, clockSeconds, changes, align, accentColor, scale, fontFamily, speed }}
      block={theme === "light" ? POSTER.paper : POSTER.ink}
    />
  </PosterFrame>
);
