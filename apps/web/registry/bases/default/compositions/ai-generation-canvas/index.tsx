import { loadFont } from "@remotion/google-fonts/Inter";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { getSafeAreaPadding, scaleFont } from "@/remotion/lib/layout";
import { EASING } from "@/remotion/lib/motion-tokens";
import { inkOn, POSTER, POSTER_FONT, POSTER_TRACKING } from "@/remotion/lib/poster";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "600", "700"],
  subsets: ["latin"],
});

/** Frames over which the whole canvas fades out at the end of the demo. */
const EXIT_DURATION = 22;
/** Metric cards land as flat poster slabs, cycling through the palette. */
const CARD_FIELDS = [POSTER.red, POSTER.teal, POSTER.gold, POSTER.ink];
const faint = (color: string, alpha: number) =>
  `${color}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

export type AiGenerationMetric = {
  label: string;
  value: string;
  delta?: string;
};

export type AiGenerationCanvasProps = {
  prompt?: string;
  accentColor?: string;
  cardCount?: number;
  metrics?: AiGenerationMetric[];
  eyebrow?: string;
  statusLabel?: string;
  speed?: number;
};

const DEFAULT_METRICS: AiGenerationMetric[] = [
  { label: "Revenue", value: "$48.2k", delta: "+12.4%" },
  { label: "Active users", value: "12,840", delta: "+18.1%" },
  { label: "Sessions", value: "9.1k", delta: "+8.7%" },
  { label: "Conversion", value: "3.8%", delta: "+2.2%" },
  { label: "Retention", value: "76%", delta: "+5.4%" },
  { label: "Latency", value: "142ms", delta: "-11.8%" },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function fittedPromptSize(prompt: string, width: number, isPortrait: boolean) {
  const base = scaleFont(isPortrait ? 46 : 34, width);
  const longCopyAdjustment = prompt.length > 56 ? 0.78 : prompt.length > 36 ? 0.88 : 1;
  return Math.round(clamp(base * longCopyAdjustment, scaleFont(24, width), base));
}

const SparkIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
    <path
      d="M12 2.6l2.58 6.82L21.4 12l-6.82 2.58L12 21.4l-2.58-6.82L2.6 12l6.82-2.58L12 2.6z"
      fill={color}
    />
  </svg>
);

const MiniBarChart: React.FC<{
  color: string;
  scale: number;
  progress: number;
}> = ({ color, scale, progress }) => {
  const bars = [0.42, 0.72, 0.56, 0.88, 0.5, 0.95, 0.66];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 8 * scale,
        height: 76 * scale,
        marginTop: 18 * scale,
      }}
    >
      {bars.map((height, index) => (
        <div
          key={index}
          style={{
            flex: 1,
            height: `${height * progress * 100}%`,
            minHeight: 4 * scale,
            background: color,
            borderRadius: 2 * scale,
            opacity: 0.3 + height * 0.7,
          }}
        />
      ))}
    </div>
  );
};

const MiniRows: React.FC<{ color: string; scale: number; progress: number }> = ({
  color,
  scale,
  progress,
}) => (
  <div
    style={{
      marginTop: 18 * scale,
      display: "flex",
      flexDirection: "column",
      gap: 8 * scale,
    }}
  >
    {[0.9, 0.7, 0.84, 0.58].map((width, index) => (
      <div
        key={index}
        style={{
          height: 10 * scale,
          width: `${width * progress * 100}%`,
          background: faint(color, 0.22),
          borderRadius: 2 * scale,
        }}
      />
    ))}
  </div>
);

const SkeletonCard: React.FC<{
  radius: number;
  scale: number;
  shimmer: number;
}> = ({ radius, scale, shimmer }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: faint(POSTER.ink, 0.06),
      borderRadius: radius,
      backfaceVisibility: "hidden",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `linear-gradient(110deg, transparent 0%, transparent ${shimmer}%, ${faint(POSTER.ink, 0.07)} ${shimmer + 16}%, transparent ${shimmer + 32}%)`,
      }}
    />
    <div style={{ padding: 24 * scale }}>
      <div
        style={{
          width: "42%",
          height: 12 * scale,
          background: faint(POSTER.ink, 0.1),
          borderRadius: 999,
        }}
      />
      <div
        style={{
          width: "72%",
          height: 34 * scale,
          background: faint(POSTER.ink, 0.1),
          borderRadius: 4 * scale,
          marginTop: 18 * scale,
        }}
      />
      <div
        style={{
          width: "100%",
          height: 82 * scale,
          background: faint(POSTER.ink, 0.06),
          borderRadius: 4 * scale,
          marginTop: 20 * scale,
        }}
      />
    </div>
  </div>
);

const MetricCard: React.FC<{
  metric: AiGenerationMetric;
  index: number;
  progress: number;
  radius: number;
  scale: number;
  width: number;
}> = ({ metric, index, progress, radius, scale, width }) => {
  const variant = index % 3;
  const field = CARD_FIELDS[index % CARD_FIELDS.length];
  const type = inkOn(field);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: field,
        borderRadius: radius,
        backfaceVisibility: "hidden",
        transform: "rotateY(180deg)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "relative",
          height: "100%",
          padding: 24 * scale,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          // The value is sized against this box, so a long figure cannot overrun the card.
          containerType: "inline-size",
        }}
      >
        <div>
          <div
            style={{
              fontSize: scaleFont(20, width),
              color: faint(type, 0.72),
              fontWeight: 600,
              fontFamily,
            }}
          >
            {metric.label}
          </div>
          <div
            style={{
              marginTop: 10 * scale,
              fontSize: `min(${scaleFont(58, width)}px, ${(100 / Math.max(1, metric.value.length * 0.62)).toFixed(2)}cqw)`,
              whiteSpace: "nowrap",
              lineHeight: 1,
              fontWeight: 800,
              letterSpacing: `${POSTER_TRACKING}em`,
              color: type,
              fontFamily: POSTER_FONT,
            }}
          >
            {metric.value}
          </div>
          {metric.delta ? (
            <div
              style={{
                marginTop: 10 * scale,
                fontSize: scaleFont(19, width),
                color: type,
                fontWeight: 700,
              }}
            >
              {metric.delta} this week
            </div>
          ) : null}
        </div>
        {variant === 0 ? (
          <MiniBarChart color={type} scale={scale} progress={progress} />
        ) : variant === 1 ? (
          <MiniRows color={type} scale={scale} progress={progress} />
        ) : (
          <div>
            <MiniBarChart color={type} scale={scale} progress={progress} />
            <MiniRows color={type} scale={scale} progress={progress} />
          </div>
        )}
      </div>
    </div>
  );
};

export const AiGenerationCanvas: React.FC<AiGenerationCanvasProps> = ({
  prompt = "Generate a revenue dashboard for this launch",
  accentColor = POSTER.red,
  cardCount = 4,
  metrics = DEFAULT_METRICS,
  eyebrow = "AI generation canvas",
  statusLabel = "Generating",
  speed = 1,
}) => {
  const { fps, width, height, durationInFrames: rawDuration } = useVideoConfig();
  // Timings are authored at 30 fps: `rawFrame` and `durationInFrames` count 30ths of a second.
  const rawFrame = (useCurrentFrame() * 30) / fps;
  const durationInFrames = (rawDuration * 30) / fps;
  const frame = rawFrame * speed;
  const safe = getSafeAreaPadding({ width, height });
  const isPortrait = height > width;
  const scale = width / 1920;
  const safeWidth = width - safe.paddingLeft - safe.paddingRight;

  /** Exit beat: the dashboard holds, then the whole canvas eases out before the last frame. */
  const exitStart = durationInFrames - EXIT_DURATION;
  const exitProgress = interpolate(
    rawFrame,
    [exitStart, durationInFrames - 1],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASING.exit },
  );

  const promptEnd = 44;
  const morphEnd = 78;
  const skeletonEnd = 104;
  const normalizedCardCount = clamp(Math.round(cardCount), 1, 6);
  const visibleMetrics = Array.from({ length: normalizedCardCount }, (_, index) => {
    return metrics[index % metrics.length] ?? DEFAULT_METRICS[index % DEFAULT_METRICS.length];
  });

  const typedCount = Math.floor(
    interpolate(frame, [6, promptEnd - 4], [0, prompt.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }),
  );
  const typedText = prompt.slice(0, typedCount);
  const cursorVisible = Math.floor(frame / 12) % 2 === 0;

  const morph = spring({
    frame: frame - promptEnd,
    fps: 30,
    config: { mass: 1, damping: 17, stiffness: 118 },
    durationInFrames: morphEnd - promptEnd,
  });

  const dashboardEnter = interpolate(frame, [morphEnd - 8, skeletonEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASING.enter,
  });
  /** Settle the shimmer clock before the exit fade begins, so nothing is
   *  mid-cycle when the canvas dissolves. */
  const settledFrame = Math.min(frame, exitStart);
  const shimmer = ((settledFrame * 1.35) % 180) - 38;

  const promptSize = fittedPromptSize(prompt, width, isPortrait);
  const headerPromptSize = scaleFont(isPortrait ? 24 : 18, width);
  const inputHeight = interpolate(
    morph,
    [0, 1],
    [scaleFont(isPortrait ? 132 : 106, width), scaleFont(isPortrait ? 76 : 62, width)],
  );
  const inputWidth = interpolate(
    morph,
    [0, 1],
    [Math.min(safeWidth, scaleFont(isPortrait ? 860 : 760, width)), safeWidth],
  );
  const inputFontSize = interpolate(morph, [0, 1], [promptSize, headerPromptSize]);
  const inputRadius = interpolate(
    morph,
    [0, 1],
    [scaleFont(22, width), scaleFont(16, width)],
  );
  const inputTranslateY = interpolate(
    morph,
    [0, 1],
    [isPortrait ? height * 0.27 : height * 0.3, 0],
  );
  const dashboardTranslate = interpolate(
    dashboardEnter,
    [0, 1],
    [scaleFont(34, width), 0],
  );

  const columns = isPortrait
    ? Math.min(2, normalizedCardCount)
    : Math.min(normalizedCardCount, 4);
  const radius = scaleFont(isPortrait ? 10 : 8, width);
  const cardMinHeight = scaleFont(isPortrait ? 250 : 270, width);
  const cardGap = scaleFont(isPortrait ? 22 : 24, width);

  return (
    <AbsoluteFill
      style={{
        background: POSTER.paper,
        color: POSTER.ink,
        overflow: "hidden",
        fontFamily,
        opacity: 1 - exitProgress,
      }}
    >
      <div
        style={{
          position: "relative",
          zIndex: 1,
          height: "100%",
          paddingTop: safe.paddingTop,
          paddingRight: safe.paddingRight,
          paddingBottom: safe.paddingBottom,
          paddingLeft: safe.paddingLeft,
          display: "flex",
          flexDirection: "column",
          gap: scaleFont(isPortrait ? 34 : 30, width),
        }}
      >
        <div
          style={{
            minHeight: inputHeight,
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          <div
            style={{
              width: inputWidth,
              height: inputHeight,
              transform: `translateY(${inputTranslateY}px)`,
              background: POSTER.ink,
              borderRadius: inputRadius,
              display: "flex",
              alignItems: morph > 0.5 ? "center" : "flex-start",
              padding: `0 ${scaleFont(isPortrait ? 24 : 22, width)}px`,
            }}
          >
            <div
              style={{
                width: scaleFont(isPortrait ? 36 : 28, width),
                height: scaleFont(isPortrait ? 36 : 28, width),
                marginTop: morph > 0.5 ? 0 : scaleFont(24, width),
                marginRight: scaleFont(16, width),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <SparkIcon size={scaleFont(isPortrait ? 31 : 24, width)} color={POSTER.gold} />
            </div>
            <div
              style={{
                minWidth: 0,
                color: POSTER.paper,
                fontSize: inputFontSize,
                lineHeight: 1.15,
                fontWeight: 600,
                paddingTop: morph > 0.5 ? 0 : scaleFont(22, width),
                textOverflow: "ellipsis",
                whiteSpace: morph > 0.7 ? "nowrap" : "normal",
              }}
            >
              {typedText}
              {frame < promptEnd && cursorVisible ? (
                <span
                  style={{
                    display: "inline-block",
                    width: Math.max(2, scaleFont(3, width)),
                    height: inputFontSize,
                    background: POSTER.gold,
                    marginLeft: scaleFont(4, width),
                    verticalAlign: "middle",
                  }}
                />
              ) : null}
            </div>
            <div
              style={{
                marginLeft: "auto",
                display: "flex",
                gap: scaleFont(10, width),
                alignItems: "center",
                opacity: interpolate(morph, [0.58, 1], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: scaleFont(10, width),
                  height: scaleFont(10, width),
                  borderRadius: 999,
                  background: POSTER.gold,
                }}
              />
              <div
                style={{
                  fontSize: scaleFont(isPortrait ? 20 : 16, width),
                  color: faint(POSTER.paper, 0.72),
                  fontWeight: 700,
                }}
              >
                {statusLabel}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            opacity: dashboardEnter,
            transform: `translateY(${dashboardTranslate}px)`,
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            gap: scaleFont(isPortrait ? 22 : 20, width),
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: isPortrait ? "flex-start" : "flex-end",
              justifyContent: "space-between",
              gap: scaleFont(24, width),
              flexDirection: isPortrait ? "column" : "row",
            }}
          >
            <div>
              <div
                style={{
                  color: accentColor,
                  fontSize: scaleFont(isPortrait ? 24 : 18, width),
                  fontWeight: 700,
                }}
              >
                {eyebrow}
              </div>
              <div
                style={{
                  marginTop: scaleFont(8, width),
                  color: POSTER.ink,
                  fontFamily: POSTER_FONT,
                  fontSize: scaleFont(isPortrait ? 56 : 48, width),
                  lineHeight: 1.02,
                  fontWeight: 800,
                  letterSpacing: `${POSTER_TRACKING}em`,
                  maxWidth: isPortrait ? safeWidth : safeWidth * 0.62,
                }}
              >
                Live metrics from one prompt
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: scaleFont(12, width),
                color: faint(POSTER.ink, 0.7),
                fontSize: scaleFont(isPortrait ? 22 : 18, width),
                fontWeight: 600,
              }}
            >
              <div
                style={{
                  width: scaleFont(9, width),
                  height: scaleFont(9, width),
                  borderRadius: 999,
                  background: POSTER.teal,
                }}
              />
              Analysis ready
            </div>
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: "grid",
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridAutoRows: `minmax(${cardMinHeight}px, 1fr)`,
              gap: cardGap,
            }}
          >
            {visibleMetrics.map((metric, index) => {
              const cardStart = skeletonEnd + index * 7;
              const cardSpring = spring({
                frame: frame - cardStart,
                fps: 30,
                config: { mass: 0.9, damping: 15, stiffness: 112 },
                durationInFrames: 28,
              });
              const rotation = interpolate(cardSpring, [0, 1], [0, 180]);
              const cardProgress = interpolate(cardSpring, [0.45, 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASING.enter,
              });

              return (
                <div
                  key={`${metric.label}-${index}`}
                  style={{
                    position: "relative",
                    perspective: scaleFont(1300, width),
                    opacity: dashboardEnter,
                    minHeight: cardMinHeight,
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      height: "100%",
                      transformStyle: "preserve-3d",
                      transform: `rotateY(${rotation}deg)`,
                    }}
                  >
                    <SkeletonCard
                      radius={radius}
                      scale={scale}
                      shimmer={shimmer}
                    />
                    <MetricCard
                      metric={metric}
                      index={index}
                      progress={cardProgress}
                      radius={radius}
                      scale={scale}
                      width={width}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
