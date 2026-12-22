import type { ReactNode } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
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
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type LowerThirdProps = {
  title: string;
  /** Strip that folds down from under the name. */
  subtitle?: string;
  /** Tab that folds up from the top of the name: LIVE, EP 12, the segment. */
  badge?: string;
  /** Edge of the frame the ribbon is pulled out of. */
  align?: "left" | "right";
  /**
   * Seconds before the strips fold away and the ribbon goes back into the edge.
   * Omit to leave it on screen for the rest of the scene.
   */
  holdSeconds?: number;
  /** The strip under the name. */
  accentColor?: string;
  /** The ribbon with the name. */
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  ribbon: 0.04,
  ribbonFor: 0.5,
  subtitle: 0.36,
  badge: 0.52,
  foldFor: 0.5,
  exitFor: 0.3,
} as const;

type BodyProps = Required<
  Pick<LowerThirdProps, "title" | "align" | "accentColor" | "fontFamily" | "speed">
> &
  Pick<LowerThirdProps, "subtitle" | "badge" | "holdSeconds"> & { plate: string; ground: string };

const RibbonBody: React.FC<BodyProps> = ({
  title,
  subtitle,
  badge,
  align,
  accentColor,
  plate,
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
  const right = align === "right";
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const margin = W * (portrait ? 0.07 : 0.05);
  const inset = short * 0.03;
  const most = W * (portrait ? 0.84 : 0.72);
  const name = fitBlock({
    text: title,
    maxWidth: most,
    maxHeight: H * (portrait ? 0.13 : 0.22),
    maxSize: short * (portrait ? 0.12 : 0.115),
    lineHeight: 1,
    width: (text) => textEm(text, fontFamily),
  });
  const role = fitBlock({
    text: subtitle ?? "",
    maxWidth: most,
    maxHeight: H * 0.12,
    maxSize: short * 0.054,
    lineHeight: 1.2,
    width: label,
  });

  const pulled =
    enterProgress(t, T.ribbon, T.ribbonFor, EASING_CUT_IN) *
    (1 - leaveProgress(t, holdSeconds, 0.16, T.exitFor));
  const folded = (at: number) =>
    enterProgress(t, at, T.foldFor, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.2));

  /** A strip hinged on the ribbon. It darkens while it is turned away. */
  const strip = (open: number, hinge: "top" | "bottom", color: string, children: ReactNode) => (
    <div
      style={{
        width: "fit-content",
        transformOrigin: hinge,
        transform: `perspective(${short * 0.9}px) rotateX(${(hinge === "top" ? -1 : 1) * (1 - open) * 90}deg)`,
        opacity: open > 0 ? 1 : 0,
        background: mixColor(color, POSTER.ink, (1 - open) * 0.55),
        color: inkOn(color),
        padding: `${inset * 0.45}px ${inset}px ${inset * 0.55}px`,
        [right ? "paddingRight" : "paddingLeft"]: margin,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: "-0.025em",
        whiteSpace: "nowrap",
        textAlign: align,
      }}
    >
      {children}
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        fontFamily,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: right ? "flex-end" : "flex-start",
        paddingBottom: H * (portrait ? 0.12 : 0.085),
        boxSizing: "border-box",
        scale: drift(frame - (fps * 0.9) / speed, fps / speed, 0.006),
        transformOrigin: right ? "right bottom" : "left bottom",
      }}
    >
      {badge
        ? strip(folded(T.badge), "bottom", inkOn(ground), <div style={{ fontSize: short * 0.046 }}>{badge}</div>)
        : null}
      <div
        style={{
          background: plate,
          color: inkOn(ground),
          overflow: "hidden",
          clipPath: `inset(0 ${right ? 0 : (1 - pulled) * 100}% 0 ${right ? (1 - pulled) * 100 : 0}%)`,
        }}
      >
        <div
          style={{
            padding: `${inset * 0.6}px ${inset * 1.4}px ${inset * 0.95}px`,
            [right ? "paddingRight" : "paddingLeft"]: margin,
            fontSize: name.size,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: `${POSTER_TRACKING}em`,
            whiteSpace: "nowrap",
            textAlign: align,
            // The name is pulled along, a little behind the ribbon's edge.
            transform: `translateX(${(right ? 1 : -1) * (1 - pulled) * 45}%)`,
          }}
        >
          {name.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
      {subtitle
        ? strip(
            folded(T.subtitle),
            "top",
            accentColor,
            <div style={{ fontSize: role.size }}>
              {role.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>,
          )
        : null}
    </AbsoluteFill>
  );
};

/**
 * A paper ribbon pulled out of the side of the frame. The name is on it, the
 * role folds down from its lower edge, the badge folds up from the upper one,
 * and it all goes back the way it came. Flat and opaque, so it reads the same
 * over any footage.
 */
export const LowerThird: React.FC<LowerThirdProps> = ({
  align = "left",
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme = "light",
  speed = 1,
  ...rest
}) => {
  const plate = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <PosterFrame background="transparent" fontFamily={fontFamily} speed={speed} blur={[]}>
        <RibbonBody
          {...rest}
          {...{ align, accentColor, plate, fontFamily, speed }}
          ground={groundOf(plate, theme)}
        />
      </PosterFrame>
    </AbsoluteFill>
  );
};
