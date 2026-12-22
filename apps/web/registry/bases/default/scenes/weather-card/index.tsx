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

export type WeatherCondition = "sun" | "cloud" | "rain" | "snow";

export type ForecastDay = {
  /** Two or three letters. */
  label: string;
  condition: WeatherCondition;
  high: number;
  low: number;
};

export type WeatherCardProps = {
  /** Place name across the top. */
  place?: string;
  /** Line under the place: a time, a date, "feels like". */
  detail?: string;
  /** The temperature the card counts up to. */
  temperature?: number;
  /** Suffix after every temperature. "°F" reads the numbers as Fahrenheit for the colours. */
  unit?: string;
  condition?: WeatherCondition;
  /** Words under the temperature. */
  conditionLabel?: string;
  /** Up to seven days. */
  forecast?: ForecastDay[];
  /** Second the temperature starts counting. */
  temperatureAtSeconds?: number;
  /** How long the count takes. */
  countSeconds?: number;
  /** Second the first forecast day rises. */
  forecastAtSeconds?: number;
  /** Seconds between forecast days. */
  staggerSeconds?: number;
  /**
   * Seconds before the forecast drops and the rest wipes away. Omit to hold;
   * the weather keeps moving either way.
   */
  holdSeconds?: number;
  /** Colour of the weather drawing and the type. Defaults to ink. */
  accentColor?: string;
  /**
   * Fixes the background. Without it the background is the temperature: teal
   * when cold, gold when mild, red when hot.
   */
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_FORECAST: ForecastDay[] = [
  { label: "Sat", condition: "sun", high: 24, low: 14 },
  { label: "Sun", condition: "cloud", high: 22, low: 13 },
  { label: "Mon", condition: "rain", high: 18, low: 12 },
  { label: "Tue", condition: "rain", high: 17, low: 11 },
  { label: "Wed", condition: "sun", high: 21, low: 12 },
];

const EXIT_FOR = 0.45;
const ICE = mixColor(POSTER.teal, POSTER.paper, 0.55);

/** The colour of a temperature in Celsius: ice, teal, gold, red. */
export function temperatureColor(celsius: number): string {
  const stops: [number, string][] = [
    [-5, ICE],
    [9, POSTER.teal],
    [19, POSTER.gold],
    [29, POSTER.red],
  ];
  if (celsius <= stops[0][0]) return stops[0][1];
  const upper = stops.findIndex(([at]) => celsius < at);
  if (upper === -1) return stops[stops.length - 1][1];
  const [fromAt, from] = stops[upper - 1];
  const [toAt, to] = stops[upper];
  return mixColor(from, to, (celsius - fromAt) / (toAt - fromAt));
}

const toCelsius = (value: number, unit: string) => (/f/i.test(unit) ? ((value - 32) * 5) / 9 : value);

/** Sun, cloud, rain or snow, drawn in one colour and always moving. */
const Sky: React.FC<{ condition: WeatherCondition; size: number; color: string; t: number }> = ({
  condition,
  size,
  color,
  t,
}) => {
  const cloud = (
    <path
      d="M28 74h46a16 16 0 0 0 0-32 22 22 0 0 0-42-6 18 18 0 0 0-4 38z"
      fill={color}
      transform={`translate(${Math.sin(t * 1.3) * 3} 0)`}
    />
  );
  const falling = (snow: boolean) =>
    Array.from({ length: 6 }, (_, i) => {
      const x = 30 + i * 9;
      const y = 76 + ((t * (snow ? 14 : 46) + i * 7) % 22);
      return snow ? (
        <circle key={i} cx={x + Math.sin(t * 2 + i) * 2} cy={y} r={2.6} fill={color} />
      ) : (
        <line key={i} x1={x} y1={y} x2={x - 2} y2={y + 6} stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      );
    });
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      {condition === "sun" ? (
        <g transform={`rotate(${t * 24} 50 50)`}>
          <circle cx={50} cy={50} r={20} fill={color} />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={47.5} y={6} width={5} height={14} fill={color} transform={`rotate(${i * 36} 50 50)`} />
          ))}
        </g>
      ) : (
        <>
          {condition === "rain" || condition === "snow" ? falling(condition === "snow") : null}
          {cloud}
        </>
      )}
    </svg>
  );
};

type BodyProps = Required<
  Pick<
    WeatherCardProps,
    | "place"
    | "temperature"
    | "unit"
    | "condition"
    | "forecast"
    | "temperatureAtSeconds"
    | "countSeconds"
    | "forecastAtSeconds"
    | "staggerSeconds"
    | "fontFamily"
    | "speed"
  >
> &
  Pick<WeatherCardProps, "detail" | "conditionLabel" | "holdSeconds" | "accentColor" | "backgroundColor">;

const WeatherBody: React.FC<BodyProps> = ({
  place,
  detail,
  temperature,
  unit,
  condition,
  conditionLabel,
  forecast,
  temperatureAtSeconds,
  countSeconds,
  forecastAtSeconds,
  staggerSeconds,
  accentColor,
  backgroundColor,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const short = Math.min(W, H);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);
  const days = forecast.slice(0, 7);

  // Counts up from somewhere cooler, so the frame warms with the number.
  const from = temperature - (/f/i.test(unit) ? 20 : 12);
  const counted = enterProgress(t, temperatureAtSeconds, countSeconds, EASING_SETTLE);
  const now = from + (temperature - from) * counted;
  const field = backgroundColor ?? temperatureColor(toCelsius(now, unit));
  const ink = accentColor ?? inkOn(field);
  const leave = leaveProgress(t, holdSeconds, 0.2, EXIT_FOR);
  const shown = enterProgress(t, 0, 0.45, EASING_SETTLE) * (1 - leave);

  const pad = short * 0.055;
  const band = days.length > 0 ? H * (portrait ? 0.24 : 0.32) : 0;
  const top = H - band;
  const sky = short * (portrait ? 0.34 : 0.42);
  const textW = W - pad * 2 - (portrait ? sky * 0.9 : sky + pad);
  const placeSize = Math.min(short * 0.085, textW / display(place));
  const detailSize = detail ? Math.min(short * 0.05, textW / label(detail)) : 0;
  const caption = fitBlock({
    text: conditionLabel ?? "",
    maxWidth: W - pad * 2 - (portrait ? 0 : sky + pad),
    maxHeight: top * 0.14,
    maxSize: short * 0.06,
    lineHeight: 1.15,
    width: label,
  });
  const headH = placeSize * 1.05 + (detail ? detailSize * 1.3 : 0);
  const room = top - pad * 2 - headH - caption.lines.length * caption.size * 1.15;
  const widest = display(`${Math.round(Math.max(Math.abs(from), Math.abs(temperature)))}`.replace(/\d/g, "0") + unit + (from < 0 || temperature < 0 ? "-" : ""));
  const big = Math.min(room / 0.86, (W - pad * 2 - (portrait ? 0 : sky)) / widest);

  const highs = days.map((day) => toCelsius(day.high, unit));
  const lowest = Math.min(...highs);
  const range = Math.max(1, Math.max(...highs) - lowest);
  const colW = W / Math.max(1, days.length);
  const dayTitle = Math.min(short * 0.046, colW * 0.3);
  const dayHigh = (text: string) => Math.min(short * 0.085, band * 0.3, (colW * 0.8) / display(text));
  // Narrow columns keep the label and drop the little drawing.
  const drawn = colW > dayTitle * 4.2;

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden", whiteSpace: "nowrap" }}>
      <AbsoluteFill style={{ clipPath: `inset(0 0 ${leave * 100}% 0)` }}>
        <div style={{ position: "absolute", left: pad, top: pad * 0.8, clipPath: `inset(0 ${(1 - shown) * 100}% -20% 0)` }}>
          <div style={{ fontSize: placeSize, fontWeight: 800, lineHeight: 1.05, letterSpacing: `${POSTER_TRACKING}em` }}>
            {place}
          </div>
          {detail ? (
            <div style={{ fontSize: detailSize, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.025em" }}>{detail}</div>
          ) : null}
        </div>
        <div
          style={{
            position: "absolute",
            left: pad,
            top: pad + headH,
            height: room,
            display: "flex",
            alignItems: "center",
            fontSize: big,
            fontWeight: 800,
            lineHeight: 0.86,
            letterSpacing: `${POSTER_TRACKING}em`,
            fontVariantNumeric: "tabular-nums",
            opacity: enterProgress(t, temperatureAtSeconds - 0.2, 0.2),
          }}
        >
          {Math.round(now)}
          {unit}
        </div>
        {conditionLabel ? (
          <div
            style={{
              position: "absolute",
              left: pad,
              top: pad + headH + room,
              fontSize: caption.size,
              fontWeight: 600,
              lineHeight: 1.15,
              letterSpacing: "-0.025em",
              clipPath: `inset(0 ${(1 - enterProgress(t, temperatureAtSeconds + countSeconds * 0.5, 0.45)) * 100}% -20% 0)`,
            }}
          >
            {caption.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : null}
        <div
          style={{
            position: "absolute",
            right: pad,
            top: portrait ? pad * 0.6 : (top - sky) / 2,
            scale: enterProgress(t, 0.1, 0.7, EASING_SETTLE),
          }}
        >
          <Sky condition={condition} size={portrait ? sky * 0.8 : sky} color={ink} t={t} />
        </div>
      </AbsoluteFill>

      {days.map((day, i) => {
        const tone = temperatureColor(highs[i]);
        const color = inkOn(tone);
        const rise = enterProgress(t, forecastAtSeconds + i * staggerSeconds, 0.55, EASING_SETTLE);
        const drop = leaveProgress(t, holdSeconds, i * 0.04, EXIT_FOR);
        const tall = band * (0.84 + 0.16 * ((highs[i] - lowest) / range));
        return (
          <div
            key={`${day.label}-${i}`}
            style={{
              position: "absolute",
              left: i * colW,
              width: colW + 1,
              top: H - tall * rise + drop * tall,
              height: tall,
              background: tone,
              color,
              boxSizing: "border-box",
              padding: `${pad * 0.45}px ${colW * 0.1}px`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: dayTitle, fontWeight: 600, letterSpacing: "-0.025em" }}>{day.label}</span>
              {drawn ? <Sky condition={day.condition} size={dayTitle * 1.3} color={color} t={t} /> : null}
            </div>
            <div
              style={{
                marginTop: dayTitle * 0.3,
                fontSize: dayHigh(`${day.high}°`),
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {day.high}°
            </div>
            <div style={{ fontSize: dayTitle, fontWeight: 600, letterSpacing: "-0.025em" }}>{day.low}°</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * The frame is the temperature. Its colour warms or cools with the number as
 * it counts, the weather keeps moving beside it, and the forecast rises from
 * the bottom as columns in the colour of each day's high.
 */
export const WeatherCard: React.FC<WeatherCardProps> = ({
  place = "Lisbon",
  detail = "Saturday, 14:20",
  temperature = 24,
  unit = "°",
  condition = "sun",
  conditionLabel = "Clear, light breeze",
  forecast = DEFAULT_FORECAST,
  temperatureAtSeconds = 0.4,
  countSeconds = 1.1,
  forecastAtSeconds = 1.3,
  staggerSeconds = 0.1,
  fontFamily = POSTER_FONT,
  speed = 1,
  ...rest
}) => (
  <PosterFrame
    background={rest.backgroundColor ?? temperatureColor(toCelsius(temperature, unit))}
    fontFamily={fontFamily}
    speed={speed}
    blur={[]}
  >
    <WeatherBody
      {...rest}
      {...{ place, detail, temperature, unit, condition, conditionLabel, forecast, temperatureAtSeconds }}
      {...{ countSeconds, forecastAtSeconds, staggerSeconds, fontFamily, speed }}
    />
  </PosterFrame>
);
