import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import {
  drift,
  EASING_CUT_OUT,
  EASING_SETTLE,
  enterProgress,
  exitProgress,
} from "@/remotion/lib/timing";

export type EndCardProps = {
  title: string;
  /** Line under the title. */
  subtitle?: string;
  /** Small line above the title. */
  eyebrow?: string;
  /** Button label. It opens the scene at full size. Omit to end on the title alone. */
  cta?: string;
  /** Address under the button. */
  url?: string;
  /** Handles or channels listed along the foot. */
  handles?: string[];
  logoSrc?: string;
  logoSize?: number;
  backgroundColor?: string;
  /** The opening colour, which is also the button. */
  accentColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /**
   * Seconds before the button grows back over the frame. Left out, the card
   * holds to the last frame, which is what a scene inside a `TransitionSeries`
   * wants.
   */
  holdSeconds?: number;
  /** Animation speed multiplier. */
  speed?: number;
};

/** Beat plan in seconds. */
const T = {
  label: 0.02,
  /** The frame starts shrinking into the button. */
  shrink: 0.62,
  shrinkFor: 0.7,
  foot: 1.1,
  press: 2.05,
  pressFor: 0.16,
  exitFor: 0.45,
} as const;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

type BodyProps = Required<Pick<EndCardProps, "title" | "accentColor" | "fontFamily" | "speed">> &
  Pick<
    EndCardProps,
    "subtitle" | "eyebrow" | "cta" | "url" | "handles" | "logoSrc" | "logoSize" | "holdSeconds"
  > & { field: string; ground: string };

const EndBody: React.FC<BodyProps> = ({
  title,
  subtitle,
  eyebrow,
  cta,
  url,
  handles = [],
  logoSrc,
  logoSize,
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
  const display = (text: string) => textEm(text, fontFamily);
  const fitSmall = (text: string, maxSize: number, maxHeight: number, maxWidth = W * 0.86) =>
    fitBlock({
      text,
      maxWidth,
      maxHeight,
      maxSize,
      lineHeight: 1.2,
      width: (line) => textEm(line, fontFamily, 600, -0.025),
    });

  // Everything that is not the title has a fixed share; the title takes the rest.
  const gap = H * (portrait ? 0.026 : 0.034);
  const logo = logoSrc ? (logoSize ?? short * 0.13) : 0;
  const brow = fitSmall(eyebrow ?? "", short * 0.052, H * 0.07);
  const sub = fitSmall(subtitle ?? "", short * 0.06, H * 0.13);
  const button = cta ? Math.min(H * 0.15, short * 0.17) : short * 0.022;
  const labelSize = cta ? Math.min(button * 0.5, (W * 0.8 - button) / display(cta)) : 0;
  const buttonWidth = cta ? display(cta) * labelSize + button : W * 0.24;
  const address = fitSmall(url ?? "", short * 0.058, H * 0.06);
  const spoken = portrait ? handles : handles.length ? [handles.join("\u2003\u2003")] : [];
  const foot = {
    lines: spoken,
    size: Math.min(
      short * 0.046,
      (W * 0.86) / Math.max(1, ...spoken.map((line) => textEm(line, fontFamily, 600, -0.025))),
    ),
  };
  const tall = (block: typeof sub, present: boolean) =>
    present ? block.lines.length * block.size * 1.2 + gap * 0.8 : 0;
  const fixed =
    (logo ? logo + gap : 0) +
    tall(brow, Boolean(eyebrow)) +
    tall(sub, Boolean(subtitle)) +
    button +
    gap * 1.3 +
    tall(address, Boolean(url)) +
    tall(foot, handles.length > 0);
  const name = fitBlock({
    text: title,
    maxWidth: W * 0.92,
    maxHeight: Math.min(H * 0.6, H * 0.9 - fixed),
    maxSize: H * 0.36,
    maxLines: portrait ? 5 : 3,
    lineHeight: 0.95,
    width: display,
  });
  const nameHeight = name.lines.length * name.size * 0.95;
  const top = (H - fixed - nameHeight) / 2;
  const at = {
    logo: top,
    brow: top + (logo ? logo + gap : 0),
    name: top + (logo ? logo + gap : 0) + tall(brow, Boolean(eyebrow)),
  };
  const subTop = at.name + nameHeight + gap * 0.8;
  const buttonTop = at.name + nameHeight + tall(sub, Boolean(subtitle)) + gap * 1.3;
  const urlTop = buttonTop + button + gap * 0.8;
  const footTop = urlTop + tall(address, Boolean(url));

  // The whole frame is the button until it shrinks to size.
  const grown = leaveProgress(t, holdSeconds, 0.05, T.exitFor);
  const shrunk =
    (t < T.shrink
      ? 0.06 * enterProgress(t, T.shrink - 0.2, 0.2, EASING_CUT_OUT)
      : mix(0.06, 1, enterProgress(t, T.shrink, T.shrinkFor, EASING_SETTLE))) * (1 - grown);
  const press =
    enterProgress(t, T.press, T.pressFor) * (1 - exitProgress(t, T.press + T.pressFor, 0.22, EASING_SETTLE));
  const width = mix(W, buttonWidth, shrunk);
  const height = mix(H, button, shrunk);
  const centre = mix(H / 2, buttonTop + button / 2, shrunk);
  const opening = cta
    ? fitBlock({
        text: cta,
        maxWidth: W * 0.92,
        maxHeight: H * 0.8,
        maxSize: H * 0.5,
        maxLines: 1,
        width: display,
      }).size
    : 0;
  const labelIn =
    enterProgress(t, T.label, 0.4, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.2));
  const footIn = (order: number) => enterProgress(t, T.foot + order * 0.1, 0.45, EASING_SETTLE);

  const rows = (block: typeof sub, y: number, shown: number, color = ink) => (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: W,
        top: y,
        color,
        fontSize: block.size,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: "-0.025em",
        whiteSpace: "pre",
        clipPath: `inset(0 ${(1 - shown) * 50}%)`,
      }}
    >
      {block.lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden", textAlign: "center" }}>
      <AbsoluteFill style={{ scale: drift(frame - ((T.shrink + 0.4) * fps) / speed, fps / speed, 0.009) }}>
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              position: "absolute",
              left: (W - logo) / 2,
              top: at.logo,
              width: logo,
              height: logo,
              objectFit: "contain",
            }}
          />
        ) : null}
        {eyebrow ? rows(brow, at.brow, 1, readableOn(ground, accentColor)) : null}
        <div
          style={{
            position: "absolute",
            left: 0,
            width: W,
            top: at.name,
            fontSize: name.size,
            fontWeight: 800,
            lineHeight: 0.95,
            letterSpacing: `${POSTER_TRACKING}em`,
            whiteSpace: "nowrap",
            transformOrigin: "bottom",
            scale: `${mix(1.12, 1, shrunk)}`,
          }}
        >
          {name.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        {subtitle ? rows(sub, subTop, 1) : null}
        {url ? rows(address, urlTop, footIn(0)) : null}
        {handles.length ? rows(foot, footTop, footIn(1)) : null}

        <div
          style={{
            position: "absolute",
            left: (W - width) / 2,
            top: centre - height / 2,
            width,
            height,
            borderRadius: (shrunk * height) / 2,
            background: accentColor,
            color: inkOn(accentColor),
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            scale: `${1 - press * 0.07}`,
          }}
        >
          {cta ? (
            <div
              style={{
                fontSize: mix(opening, labelSize, shrunk),
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: `${POSTER_TRACKING}em`,
                whiteSpace: "nowrap",
                clipPath: `inset(${(1 - labelIn) * 50}% -5%)`,
              }}
            >
              {cta}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * The frame turns into the button. The call to action opens the scene at full
 * size, the colour around it shrinks to a button, and what it uncovers is the
 * rest of the card. On the way out the button grows back over everything.
 */
export const EndCard: React.FC<EndCardProps> = ({
  accentColor = POSTER.red,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme = "light",
  holdSeconds,
  speed = 1,
  ...rest
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, 1.6],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.6] as const]),
      ]}
    >
      <EndBody
        {...rest}
        {...{ accentColor, field, fontFamily, holdSeconds, speed }}
        ground={groundOf(field, theme)}
      />
    </PosterFrame>
  );
};
