import { loadFont } from "@remotion/google-fonts/NotoColorEmoji";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { POSTER, POSTER_FONT, PosterFrame } from "@/remotion/lib/poster";
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

/**
 * The reactions are the whole subject, so they cannot be left to the system
 * font stack: a render worker without a colour emoji font draws tofu.
 */
const { fontFamily: loadedEmojiFamily } = loadFont("normal", {
  weights: ["400"],
  subsets: ["emoji"],
});

/** Falls back to the platform emoji font if the webfont never arrives. */
const EMOJI_FONT_STACK = `${loadedEmojiFamily}, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;

export type ReactionBurstProps = {
  /**
   * Glyphs cycled through as reactions spawn. Strings are drawn in Noto Color
   * Emoji; pass elements instead to use your own marks.
   */
  reactions?: React.ReactNode[];
  /** Colours of the discs the reactions ride on, cycled. Pass `[]` for bare glyphs. */
  colors?: string[];
  /** Reactions spawned per second. */
  ratePerSecond?: number;
  /** Which edge the stream rises along. */
  align?: "left" | "right";
  /** Seconds a single reaction takes to travel its full arc. */
  lifeSeconds?: number;
  /** Sideways sway, peak to peak, in pixels at a 720 px short edge. */
  drift?: number;
  /** Glyph size in pixels at a 720 px short edge. */
  size?: number;
  /** Fraction of the frame height a reaction climbs. */
  rise?: number;
  /**
   * Seconds after which no new reactions spawn. The ones already in flight
   * finish their arc. Omit to keep the stream running for the whole scene.
   */
  stopAfterSeconds?: number;
  /** Seeds the per-reaction jitter. Give two streams in one video different seeds. */
  seed?: string | number;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_COLORS = [POSTER.red, POSTER.gold, POSTER.teal, POSTER.paper];

/** Seconds a reaction takes to launch, and the share of its life it spends shrinking away. */
const LAUNCH = 0.26;
const SHRINK = 0.22;

/** Indexes of the reactions in the air at `seconds`. Pure, so renders in any order agree. */
export function reactionsInFlight(
  seconds: number,
  ratePerSecond: number,
  lifeSeconds: number,
  stopAfterSeconds?: number,
): number[] {
  if (!(ratePerSecond > 0) || !(lifeSeconds > 0) || seconds < 0) return [];
  const every = 1 / ratePerSecond;
  const newest = Math.floor(seconds / every);
  const last = stopAfterSeconds === undefined ? newest : Math.min(newest, Math.floor(stopAfterSeconds / every));
  const oldest = Math.max(0, Math.floor((seconds - lifeSeconds) / every) + 1);
  return Array.from({ length: Math.max(0, last - oldest + 1) }, (_, i) => oldest + i);
}

/**
 * Squash and stretch for one reaction, from its age as a share of its life.
 * It launches tall and thin, lands round, and shrinks to a point at the top.
 */
export function reactionShape(age: number, lifeSeconds: number): { scale: number; stretch: number } {
  const launch = enterProgress(age, 0, LAUNCH, EASING_SETTLE);
  const life = age / lifeSeconds;
  const shrink = Math.min(1, Math.max(0, (life - (1 - SHRINK)) / SHRINK));
  return {
    scale: launch * (1 - shrink * shrink),
    stretch: 1 + 0.32 * Math.sin(Math.PI * launch) * (1 - launch * 0.4),
  };
}

type BodyProps = Required<Omit<ReactionBurstProps, "stopAfterSeconds">> &
  Pick<ReactionBurstProps, "stopAfterSeconds">;

const BurstBody: React.FC<BodyProps> = ({
  reactions,
  colors,
  ratePerSecond,
  align,
  lifeSeconds,
  drift,
  size,
  rise,
  stopAfterSeconds,
  seed,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const seconds = (frame / fps) * speed;
  const short = Math.min(W, H);
  const u = short / 720;
  const noise = (index: number, salt: number) => random(`${seed}-${index}-${salt}`);

  const glyph = size * u;
  const disc = colors.length > 0 ? glyph * 1.55 : glyph;
  const margin = short * 0.06;
  const travel = H * rise;
  const laneX = align === "right" ? W - margin - disc : margin + disc;
  const every = 1 / ratePerSecond;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {reactionsInFlight(seconds, ratePerSecond, lifeSeconds, stopAfterSeconds).map((index) => {
        const age = seconds - index * every;
        const life = age / lifeSeconds;
        const { scale, stretch } = reactionShape(age, lifeSeconds);
        // Barely decelerating, so the stream spreads over the whole climb.
        const climb = Math.pow(Math.min(1, Math.max(0, life)), 0.86) * travel;
        const sway =
          Math.sin(life * Math.PI * 2 + noise(index, 1) * Math.PI * 2) * drift * u * (0.55 + noise(index, 2) * 0.75) +
          (noise(index, 3) - 0.5) * disc * 0.9;
        const tilt = (noise(index, 5) - 0.5) * 30 * (1 - life);
        const own = disc * (0.82 + noise(index, 4) * 0.36);
        const color = colors.length > 0 ? colors[index % colors.length] : undefined;
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: laneX + sway - own / 2,
              top: H - margin - own - climb,
              width: own,
              height: own,
              borderRadius: "50%",
              background: color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `rotate(${tilt}deg) scale(${scale / Math.sqrt(stretch)}, ${scale * stretch})`,
              transformOrigin: "50% 100%",
            }}
          >
            <span style={{ fontFamily: EMOJI_FONT_STACK, fontSize: (own / disc) * glyph * (color ? 0.92 : 1), lineHeight: 1 }}>
              {reactions[index % reactions.length]}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A steady stream of reactions up one edge. Each one launches stretched from
 * the bottom, lands round on its colour disc, sways as it climbs, and shrinks
 * to a point near the top. Transparent, so lay it over footage.
 */
export const ReactionBurst: React.FC<ReactionBurstProps> = ({
  reactions = ["❤️", "👍", "🔥", "😂", "✨"],
  colors = DEFAULT_COLORS,
  ratePerSecond = 6,
  align = "right",
  lifeSeconds = 2.6,
  drift = 46,
  size = 56,
  rise = 0.72,
  seed = "reaction-burst",
  speed = 1,
  stopAfterSeconds,
}) => (
  <PosterFrame background="transparent" fontFamily={POSTER_FONT} speed={speed} blur={[]}>
    <BurstBody
      {...{ reactions, colors, ratePerSecond, align, lifeSeconds, drift, size, rise, stopAfterSeconds, seed, speed }}
    />
  </PosterFrame>
);
