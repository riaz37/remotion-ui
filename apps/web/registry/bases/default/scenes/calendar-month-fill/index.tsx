import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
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
import { EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type CalendarEvent = {
  /** Day of the month, 1-based. */
  day: number;
  label: string;
  color?: string;
};

export type CalendarMonthFillProps = {
  /** Month name in the header. */
  month?: string;
  /** Year beside the month. */
  year?: string;
  /** Days in the month. */
  daysInMonth?: number;
  /** Weekday column the 1st falls in, 0 = Monday. */
  startWeekday?: number;
  /** Day given the ring. Pass -1 for none. */
  todayDay?: number;
  events?: CalendarEvent[];
  /** Weekday column headings. */
  weekdayLabels?: string[];
  /** Second the grid has finished arriving and the sweep sets off. */
  gridAtSeconds?: number;
  /** Second the sweep reaches the first event. */
  eventsAtSeconds?: number;
  /** Seconds between events. */
  staggerSeconds?: number;
  /** Seconds before the month wipes away. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the sweep: the days already spent. Defaults to ink or paper, whichever reads. */
  accentColor?: string;
  backgroundColor?: string;
  /** Paper or ink page when `backgroundColor` is not set. */
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_EVENTS: CalendarEvent[] = [
  { day: 4, label: "Kickoff" },
  { day: 7, label: "Design review" },
  { day: 12, label: "Beta cut" },
  { day: 15, label: "Render day" },
  { day: 19, label: "Launch" },
  { day: 23, label: "Retro" },
  { day: 27, label: "Roadmap" },
];

const DEFAULT_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const EVENT_COLORS = [POSTER.red, POSTER.teal, POSTER.gold];
const EXIT_FOR = 0.4;
/** Seconds the sweep takes from the last event to the end of the month. */
const RUN_OUT = 0.7;

/** The events in day order, with the second the sweep reaches each. */
export function eventTimes(
  events: CalendarEvent[],
  eventsAtSeconds: number,
  staggerSeconds: number,
): { event: CalendarEvent; index: number; at: number }[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.day - b.event.day || a.index - b.index)
    .map((entry, order) => ({ ...entry, at: eventsAtSeconds + order * Math.max(0.01, staggerSeconds) }));
}

/**
 * How far the sweep has got, as a day number with a fraction: every day below
 * it is spent. It sets off at `startAt`, reaches each event's day on that
 * event's second, and runs on to the end of the month.
 */
export function sweepDay(
  t: number,
  startAt: number,
  daysInMonth: number,
  timed: { event: CalendarEvent; at: number }[],
): number {
  const knots = timed.reduce<[number, number][]>(
    (list, { event, at }) => {
      const [lastAt, lastDay] = list[list.length - 1];
      return [...list, [Math.max(at, lastAt + 0.01), Math.max(lastDay, Math.min(daysInMonth, event.day) + 1)]];
    },
    [[startAt, 1]],
  );
  const [endAt, endDay] = knots[knots.length - 1];
  const all = endDay < daysInMonth + 1 ? [...knots, [endAt + RUN_OUT, daysInMonth + 1] as [number, number]] : knots;
  if (all.length === 1) return t >= startAt ? daysInMonth + 1 : 1;
  return interpolate(
    t,
    all.map(([at]) => at),
    all.map(([, day]) => day),
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
}

type BodyProps = Required<
  Pick<
    CalendarMonthFillProps,
    | "month"
    | "year"
    | "daysInMonth"
    | "startWeekday"
    | "todayDay"
    | "events"
    | "weekdayLabels"
    | "gridAtSeconds"
    | "eventsAtSeconds"
    | "staggerSeconds"
    | "fontFamily"
    | "speed"
  >
> & { field: string; spent: string; holdSeconds?: number };

const MonthBody: React.FC<BodyProps> = ({
  month,
  year,
  daysInMonth,
  startWeekday,
  todayDay,
  events,
  weekdayLabels,
  gridAtSeconds,
  eventsAtSeconds,
  staggerSeconds,
  field,
  spent,
  holdSeconds,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);

  const pad = short * 0.055;
  const gap = Math.max(2, short * 0.007);
  const first = ((startWeekday % 7) + 7) % 7;
  const rows = Math.ceil((first + daysInMonth) / 7);
  const timed = eventTimes(events, eventsAtSeconds, staggerSeconds);
  const colorOf = (index: number) => events[index].color ?? EVENT_COLORS[index % EVENT_COLORS.length];
  const sweep = sweepDay(t, gridAtSeconds, daysInMonth, timed);

  // Header: month on the left, the event the sweep is on takes the rest.
  const headH = H * (portrait ? 0.2 : 0.22);
  const monthW = portrait ? W - pad * 2 : (W - pad * 2) * 0.42;
  const monthSize = Math.min(short * 0.12, (headH * (portrait ? 0.45 : 0.62)) / 1.02, monthW / Math.max(0.01, display(month)));
  const yearSize = Math.max(short * 0.045, monthSize * 0.36);
  const eventBox = { w: portrait ? W - pad * 2 : (W - pad * 2) * 0.55, h: portrait ? headH * 0.5 : headH * 0.7 };

  const weekH = short * 0.065;
  const gridTop = pad + headH + weekH;
  const cellW = (W - pad * 2 + gap) / 7;
  const cellH = (H - gridTop - pad + gap) / rows;
  const numSize = Math.max(short * 0.045, Math.min(cellH * 0.32, cellW * 0.3));
  const weekSize = Math.min(short * 0.045, (cellW - gap) / Math.max(0.01, ...weekdayLabels.map(label)));
  const leave = (column: number) => leaveProgress(t, holdSeconds, column * 0.04, EXIT_FOR);
  const headOut = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden", whiteSpace: "nowrap", scale: 1 + t * 0.005 }}>
      <div
        style={{
          position: "absolute",
          left: pad,
          top: pad,
          clipPath: `inset(-10% ${Math.max(1 - enterProgress(t, 0, 0.5, EASING_SETTLE), headOut) * 100}% -20% 0)`,
        }}
      >
        <div style={{ fontSize: monthSize, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>{month}</div>
        <div style={{ fontSize: yearSize, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>{year}</div>
      </div>
      <div
        style={{
          position: "absolute",
          right: pad,
          top: portrait ? pad + headH - eventBox.h : pad,
          width: eventBox.w,
          height: eventBox.h,
          overflow: "hidden",
          clipPath: `inset(0 0 0 ${headOut * 100}%)`,
        }}
      >
        {timed.map(({ event, index, at }, order) => {
          const next = timed[order + 1];
          // Each name pushes the last one out sideways.
          const inX = 1 - enterProgress(t, at, 0.42, EASING_CUT_IN);
          const outX = next ? enterProgress(t, next.at, 0.42, EASING_CUT_IN) : 0;
          if (inX >= 1 || outX >= 1) return null;
          const name = fitBlock({ text: event.label, maxWidth: eventBox.w * 0.8, maxHeight: eventBox.h, maxSize: short * 0.11, width: display });
          const nameW = Math.max(0, ...name.lines.map(display)) * name.size;
          const rawDay = Math.min(name.size * 0.8, eventBox.h * 0.8);
          // Number and name together never run past the header box.
          const fit = Math.min(1, eventBox.w / Math.max(1, nameW + (display(String(event.day)) + 0.35) * rawDay));
          const daySize = rawDay * fit;
          const nameSize = name.size * fit;
          return (
            <div
              key={`${event.day}-${index}`}
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: daySize * 0.35,
                translate: `${(inX - outX) * eventBox.w}px`,
              }}
            >
              <span style={{ fontSize: daySize, fontWeight: 800, color: colorOf(index), letterSpacing: `${POSTER_TRACKING}em`, fontVariantNumeric: "tabular-nums" }}>
                {event.day}
              </span>
              <span style={{ fontSize: nameSize, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
                {name.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </span>
            </div>
          );
        })}
      </div>

      {weekdayLabels.slice(0, 7).map((day, column) => (
        <div
          key={`${day}-${column}`}
          style={{
            position: "absolute",
            left: pad + column * cellW,
            top: pad + headH,
            width: cellW - gap,
            height: weekH,
            fontSize: weekSize,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            display: "flex",
            alignItems: "center",
            opacity: enterProgress(t, 0.1 + column * 0.03, 0.3),
            clipPath: `inset(0 0 0 ${leave(column) * 100}%)`,
          }}
        >
          {day}
        </div>
      ))}

      {Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const slot = first + i;
        const column = slot % 7;
        const row = Math.floor(slot / 7);
        const hit = timed.find(({ event }) => event.day === day);
        const fill = Math.min(1, Math.max(0, sweep - day));
        const tone = hit ? colorOf(hit.index) : spent;
        const empty = mixColor(field, ink, 0.07);
        const arrive = enterProgress(t, (column + row) * 0.03, 0.4, EASING_SETTLE);
        const fitLabel = hit
          ? fitBlock({ text: hit.event.label, maxWidth: cellW - gap - numSize * 0.6, maxHeight: cellH - gap - numSize * 1.4, maxSize: short * 0.05, width: label })
          : undefined;
        const showLabel = fitLabel !== undefined && fitLabel.size >= short * 0.04;
        const textOn = (ground: string) => inkOn(ground);
        const content = (ground: string) => (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: ground,
              color: textOn(ground),
              padding: numSize * 0.3,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: numSize, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{day}</span>
            {showLabel && ground !== empty ? (
              <span style={{ fontSize: fitLabel.size, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                {fitLabel.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </span>
            ) : null}
          </div>
        );
        return (
          <div
            key={day}
            style={{
              position: "absolute",
              left: pad + column * cellW,
              top: gridTop + row * cellH,
              width: cellW - gap,
              height: cellH - gap,
              overflow: "hidden",
              opacity: arrive,
              clipPath: `inset(0 0 0 ${leave(column) * 100}%)`,
            }}
          >
            {content(empty)}
            {/* The sweep passes through the cell from left to right. */}
            <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}>{content(tone)}</div>
            {day === todayDay ? (
              <div style={{ position: "absolute", inset: 0, border: `${Math.max(3, short * 0.008)}px solid ${ink}`, boxSizing: "border-box" }} />
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A month read through. A sweep spends the days one after another, event days
 * flood with their colour as it reaches them, and each event's name pushes
 * the last one out of the header. On the way out the month wipes away column
 * by column.
 */
export const CalendarMonthFill: React.FC<CalendarMonthFillProps> = ({
  month = "August",
  year = "2026",
  daysInMonth = 31,
  startWeekday = 5,
  todayDay = 15,
  events = DEFAULT_EVENTS,
  weekdayLabels = DEFAULT_WEEKDAYS,
  gridAtSeconds = 0.5,
  eventsAtSeconds = 0.95,
  staggerSeconds = 0.32,
  accentColor,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
  holdSeconds,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <MonthBody
        {...{ month, year, daysInMonth, startWeekday, todayDay, events, weekdayLabels, gridAtSeconds, eventsAtSeconds }}
        {...{ staggerSeconds, field, holdSeconds, fontFamily, speed }}
        spent={accentColor ?? inkOn(field)}
      />
    </PosterFrame>
  );
};
