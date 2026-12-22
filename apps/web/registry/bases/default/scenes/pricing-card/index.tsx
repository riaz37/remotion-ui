import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { countTo } from "@/remotion/lib/chart-utils";
import {
  balanceLines,
  fitBlock,
  groundOf,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type PricingCardProps = {
  /** Tier name above the price. */
  tier?: string;
  /** Line at the top of the receipt. Pass an empty string to drop it. */
  badge?: string;
  /** The number the price rolls up to. */
  price?: number;
  /** Symbol set ahead of the number. */
  currency?: string;
  /** Cadence printed after the price — "/mo", "per seat", anything short. */
  period?: string;
  /** Line under the price. */
  note?: string;
  /**
   * Price the card was. The figure rolls from it instead of from zero, and it
   * stays struck through beside the note.
   */
  wasPrice?: number;
  /** Printed on the receipt, one line at a time. */
  features?: string[];
  /** Call to action, on a slab that slides out of the frame edge. Omit to drop it. */
  ctaLabel?: string;
  /** Second the price starts rolling. */
  priceAtSeconds?: number;
  /** How long the roll takes. */
  rollSeconds?: number;
  /** Second the first feature prints. */
  featuresAtSeconds?: number;
  /** Seconds between features. */
  featureStaggerSeconds?: number;
  /**
   * Seconds before the receipt drops and the slab goes back. Omit to leave the
   * card up for the rest of the scene.
   */
  holdSeconds?: number;
  /** The slab behind the call to action. Defaults to the text colour. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the card sits on teal. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_FEATURES = [
  "2,000 render minutes a month",
  "4K exports, no watermark",
  "9 team seats",
  "Render API and webhooks",
  "Priority render queue",
];

/** Beat plan in seconds. Price and feature times come from the props. */
const T = {
  tier: 0.04,
  /** One pull of the paper. */
  feedFor: 0.17,
  tear: 0.12,
  tearFor: 0.45,
  ctaFor: 0.5,
  exitFor: 0.45,
} as const;

const LINE = 1.08;
/** Teeth along the torn edge. */
const TEETH = 26;

type BodyProps = Required<
  Pick<
    PricingCardProps,
    | "tier"
    | "price"
    | "currency"
    | "features"
    | "priceAtSeconds"
    | "rollSeconds"
    | "featuresAtSeconds"
    | "featureStaggerSeconds"
    | "fontFamily"
    | "speed"
  >
> &
  Pick<PricingCardProps, "badge" | "period" | "note" | "wasPrice" | "ctaLabel" | "holdSeconds"> & {
    accent: string;
    field: string;
    ground: string;
  };

const PricingBody: React.FC<BodyProps> = ({
  tier,
  badge,
  price,
  currency,
  period,
  note,
  wasPrice,
  features,
  ctaLabel,
  priceAtSeconds,
  rollSeconds,
  featuresAtSeconds,
  featureStaggerSeconds,
  holdSeconds,
  accent,
  field,
  ground,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const ink = inkOn(ground);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);

  const pad = W * (portrait ? 0.06 : 0.04);
  const paperWidth = W * (portrait ? 0.88 : 0.4);
  const paperLeft = portrait ? (W - paperWidth) / 2 : W - paperWidth - pad;
  const column = portrait ? W - pad * 2 : paperLeft - pad * 2;

  // Price: sized for the widest figure it passes through, so nothing reflows.
  const decimals = [price, wasPrice ?? 0].every(Number.isInteger) ? 0 : 2;
  const figure = (amount: number) => `${currency}${amount.toFixed(decimals)}`;
  const figureEm = Math.max(
    ...[price, wasPrice ?? 0].map((amount) => textEm(figure(amount).replace(/\d/g, "0"), fontFamily, 800, -0.055)),
  );
  const periodSize = short * 0.07;
  const periodWidth = period ? label(period) * periodSize + short * 0.03 : 0;
  const priceSize = Math.min((column - periodWidth) / figureEm, H * (portrait ? 0.24 : 0.46));
  const roll = enterProgress(t, priceAtSeconds, rollSeconds, EASING_SETTLE);
  const start = wasPrice ?? 0;
  const now =
    roll >= 1 ? price : decimals ? start + (price - start) * roll : start + countTo(price - start, roll);

  const tierSize = Math.min(short * (portrait ? 0.12 : 0.125), column / Math.max(0.01, display(tier)));
  const struck = wasPrice === undefined ? "" : figure(wasPrice);
  const noteBlock = fitBlock({
    text: note ?? "",
    maxWidth: column - (struck ? label(struck) * short * 0.05 + W * 0.015 : 0),
    maxHeight: H * 0.12,
    maxSize: short * 0.05,
    lineHeight: 1.2,
    width: label,
  });
  const hasNote = Boolean(note || struck);
  const slab = ctaLabel ? Math.min(H * 0.14, short * 0.15) : 0;
  const ctaSize = ctaLabel ? Math.min(slab * 0.46, (column - pad * 0.6) / display(ctaLabel)) : 0;
  const gap = H * (portrait ? 0.012 : 0.02);
  const noteHeight = hasNote ? Math.max(1, noteBlock.lines.length) * Math.max(noteBlock.size, short * 0.04) * 1.2 + gap : 0;
  const leftHeight = tierSize + gap + priceSize * 0.86 + gap + noteHeight + (slab ? slab + gap * 2 : 0);
  const leftTop = portrait ? H * 0.055 : (H - leftHeight) / 2;

  // Receipt: one size for every line, as large as the paper takes.
  const margin = paperWidth * 0.075;
  const badgeSize = badge ? Math.min(short * 0.06, (paperWidth - margin * 2) / display(badge)) : 0;
  const badgeHeight = badge ? badgeSize * 1.7 : margin * 0.6;
  const tooth = paperWidth / TEETH;
  const most = (portrait ? H - leftTop - leftHeight - H * 0.05 : H * 0.88) - badgeHeight - tooth * 2 - margin * 0.4;
  const rowRoom = most / Math.max(1, features.length);
  const tick = 1.25;
  const breakAt = (text: string, size: number) =>
    balanceLines(text, Math.max(1, Math.ceil((display(text) * size) / (paperWidth - margin * 2 - tick * size))), display);
  const wraps = (size: number) => features.map((feature) => breakAt(feature, size));
  const fits = (size: number) =>
    wraps(size).every(
      (lines) =>
        lines.length * LINE * size <= rowRoom * 0.82 &&
        lines.every((line) => (display(line) + tick) * size <= paperWidth - margin * 2 + 1),
    );
  let size = short * 0.062;
  while (size > 8 && !fits(size)) size -= 0.5;
  const lines = wraps(size);
  const rowHeights = lines.map((row) => Math.min(rowRoom, row.length * LINE * size + size * 0.95));
  const paperHeight = badgeHeight + rowHeights.reduce((a, b) => a + b, 0) + margin * 0.4 + tooth;

  // Each feature is one pull of the paper out of the bottom of the frame.
  const feed = (i: number) =>
    enterProgress(t, featuresAtSeconds + i * featureStaggerSeconds, T.feedFor, EASING_CUT_IN);
  const printed =
    badgeHeight * enterProgress(t, featuresAtSeconds - 0.2, T.feedFor, EASING_CUT_IN) +
    rowHeights.reduce((sum, height, i) => sum + height * feed(i), 0);
  const lastAt = featuresAtSeconds + Math.max(0, features.length - 1) * featureStaggerSeconds + T.feedFor;
  const torn = enterProgress(t, lastAt + T.tear, T.tearFor, EASING_SETTLE);
  const restTop = portrait ? H - paperHeight - H * 0.035 : (H - paperHeight) / 2;
  const drop = leaveProgress(t, holdSeconds, 0.04, T.exitFor);
  const paperTop = H - printed + (restTop - (H - printed)) * torn + drop * (H - restTop) * 1.15;
  const sway = torn * (portrait ? -1 : -1.6) - drop * 7 + Math.sin(t * 1.1) * 0.25 * torn;

  const ctaAt = lastAt + T.tear + 0.1;
  const slabIn = enterProgress(t, ctaAt, T.ctaFor, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0, 0.3));
  const shown = (at: number) =>
    enterProgress(t, at, 0.45, EASING_SETTLE) * (1 - leaveProgress(t, holdSeconds, 0.12, 0.3));

  const teeth = Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const x = (i / (TEETH * 2)) * 100;
    return `${x}% ${i % 2 === 0 ? "100%" : `calc(100% - ${tooth * 0.6}px)`}`;
  });

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: drift(frame - (1.2 * fps) / speed, fps / speed, 0.006) }}>
        <div style={{ position: "absolute", left: pad, top: leftTop, width: column, whiteSpace: "nowrap" }}>
          <div
            style={{
              fontSize: tierSize,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: `${POSTER_TRACKING}em`,
              clipPath: `inset(-10% ${(1 - shown(T.tier)) * 100}% -20% -5%)`,
            }}
          >
            {tier}
          </div>
          <div
            style={{
              marginTop: gap,
              display: "flex",
              alignItems: "baseline",
              fontSize: priceSize,
              fontWeight: 800,
              lineHeight: 0.86,
              letterSpacing: "-0.055em",
              fontVariantNumeric: "tabular-nums",
              transformOrigin: "left bottom",
              transform: `scaleY(${shown(Math.max(0, priceAtSeconds - 0.12))})`,
            }}
          >
            {figure(now)}
            {period ? (
              <span
                style={{
                  marginLeft: short * 0.03,
                  fontSize: periodSize,
                  fontWeight: 600,
                  letterSpacing: "-0.025em",
                }}
              >
                {period}
              </span>
            ) : null}
          </div>
          {hasNote ? (
            <div
              style={{
                marginTop: gap * 2,
                display: "flex",
                gap: W * 0.015,
                fontSize: note ? noteBlock.size : short * 0.05,
                fontWeight: 600,
                lineHeight: 1.2,
                letterSpacing: "-0.025em",
                clipPath: `inset(0 ${(1 - shown(priceAtSeconds + rollSeconds * 0.6)) * 100}% 0 0)`,
              }}
            >
              {struck ? (
                <span style={{ textDecoration: "line-through", textDecorationThickness: "0.1em" }}>{struck}</span>
              ) : null}
              {note ? (
                <span>
                  {noteBlock.lines.map((line) => (
                    <span key={line} style={{ display: "block" }}>
                      {line}
                    </span>
                  ))}
                </span>
              ) : null}
            </div>
          ) : null}
          {ctaLabel ? (
            <div style={{ marginTop: gap * 2, marginLeft: -pad * 1.2, height: slab, overflow: "hidden" }}>
              <div
                style={{
                  width: "fit-content",
                  height: slab,
                  paddingLeft: pad * 1.2,
                  paddingRight: pad * 0.6,
                  display: "flex",
                  alignItems: "center",
                  background: accent,
                  color: inkOn(accent),
                  fontSize: ctaSize,
                  fontWeight: 800,
                  letterSpacing: `${POSTER_TRACKING}em`,
                  transform: `translateX(${(1 - slabIn) * -101}%)`,
                }}
              >
                {ctaLabel}
              </div>
            </div>
          ) : null}
        </div>

        {printed > 0 && features.length > 0 ? (
          <div
            style={{
              position: "absolute",
              left: paperLeft,
              top: paperTop,
              width: paperWidth,
              height: paperHeight,
              boxSizing: "border-box",
              padding: `0 ${margin}px`,
              background: field === POSTER.paper ? POSTER.ink : POSTER.paper,
              color: field === POSTER.paper ? POSTER.paper : POSTER.ink,
              clipPath: `polygon(0 0, 100% 0, ${[...teeth].reverse().join(", ")})`,
              transform: `rotate(${sway}deg)`,
              whiteSpace: "nowrap",
            }}
          >
            <div
              style={{
                height: badgeHeight,
                display: "flex",
                alignItems: "center",
                fontSize: badgeSize,
                fontWeight: 800,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {badge}
            </div>
            {features.map((feature, i) => (
              <div
                key={`${feature}-${i}`}
                style={{
                  height: rowHeights[i],
                  boxSizing: "border-box",
                  borderTop: `${Math.max(1, short * 0.003)}px dashed currentColor`,
                  display: "flex",
                  alignItems: "center",
                  gap: size * 0.45,
                  fontSize: size,
                  fontWeight: 600,
                  lineHeight: LINE,
                  letterSpacing: "-0.03em",
                }}
              >
                <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                  <path d="M2.5 13l6.5 6.5L21.5 5" stroke="currentColor" strokeWidth={4} />
                </svg>
                <span>
                  {lines[i].map((line) => (
                    <span key={line} style={{ display: "block" }}>
                      {line}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * A price with its receipt. The number rolls up as large as its column allows
 * while the receipt is pulled out of the bottom of the frame, one jerk per
 * feature. Then it tears off and the call to action slides out beside it.
 * Portrait puts the price above the receipt.
 */
export const PricingCard: React.FC<PricingCardProps> = ({
  tier = "Studio",
  badge = "Most picked",
  price = 32,
  currency = "$",
  period = "/mo",
  note = "Billed annually. Cancel whenever.",
  features = DEFAULT_FEATURES,
  ctaLabel = "Start rendering",
  priceAtSeconds = 0.3,
  rollSeconds = 0.9,
  featuresAtSeconds = 0.75,
  featureStaggerSeconds = 0.24,
  holdSeconds,
  accentColor,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  speed = 1,
  ...rest
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.teal);
  const ground = groundOf(field, theme);
  const settled = featuresAtSeconds + features.length * featureStaggerSeconds + T.feedFor + T.tear + T.tearFor;

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, settled + 0.2],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.6] as const]),
      ]}
    >
      <PricingBody
        {...rest}
        {...{
          tier, badge, price, currency, period, note, features, ctaLabel, priceAtSeconds, rollSeconds,
          featuresAtSeconds, featureStaggerSeconds, holdSeconds, field, ground, fontFamily, speed,
        }}
        accent={accentColor ?? inkOn(ground)}
      />
    </PosterFrame>
  );
};
