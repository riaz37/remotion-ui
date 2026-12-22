import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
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
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

/** `true` ticks, `false` is punched out, a string prints as it is. */
export type MatrixCell = boolean | string;

export type MatrixRow = {
  label: string;
  /** One entry per column, in column order. */
  cells: MatrixCell[];
};

export type ComparisonTableProps = {
  /** Column headings. The column of row labels has none. */
  columns?: string[];
  rows?: MatrixRow[];
  /** Heading of the table. Pass an empty string to drop it. */
  title?: string;
  /** Index into `columns` of the accented strip. Pass -1 for none. */
  highlightColumn?: number;
  /** Small line under the heading of the highlighted column. */
  highlightLabel?: string;
  /** Second the first row is punched. */
  startAtSeconds?: number;
  /** Seconds between rows. */
  rowStaggerSeconds?: number;
  /**
   * Seconds before the strips drop out of the frame. Omit to hold, which is
   * right inside a `TransitionSeries`, where the transition covers the tail.
   */
  holdSeconds?: number;
  /** Colour of the highlighted strip. */
  accentColor?: string;
  /** Colour of the other strips. */
  stripColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the table sits on gold. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_COLUMNS = ["Free", "Studio", "Scale"];

const DEFAULT_ROWS: MatrixRow[] = [
  { label: "Render minutes", cells: ["60", "2,000", "Unlimited"] },
  { label: "1080p exports", cells: [true, true, true] },
  { label: "4K exports", cells: [false, true, true] },
  { label: "Team seats", cells: ["1", "9", "Unlimited"] },
  { label: "Render API", cells: [false, true, true] },
  { label: "Priority queue", cells: [false, false, true] },
];

/** Beat plan in seconds. Row times come from the props. */
const T = { strip: 0.02, stripStagger: 0.08, stripFor: 0.55, cellStagger: 0.06, exitFor: 0.45 } as const;

/** A rectangle with round holes in it, for `clip-path` with the even-odd rule. */
export function punchedPath(
  width: number,
  height: number,
  holes: readonly { x: number; y: number; r: number }[],
): string {
  const circles = holes
    .filter((hole) => hole.r > 0)
    .map(({ x, y, r }) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`);
  return [`M0 0H${width}V${height}H0Z`, ...circles].join("");
}

type BodyProps = Required<
  Pick<
    ComparisonTableProps,
    | "columns"
    | "rows"
    | "highlightColumn"
    | "startAtSeconds"
    | "rowStaggerSeconds"
    | "accentColor"
    | "stripColor"
    | "fontFamily"
    | "speed"
  >
> &
  Pick<ComparisonTableProps, "title" | "highlightLabel" | "holdSeconds"> & { field: string; ground: string };

const TableBody: React.FC<BodyProps> = ({
  columns,
  rows,
  title,
  highlightColumn,
  highlightLabel,
  startAtSeconds,
  rowStaggerSeconds,
  accentColor,
  stripColor,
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
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);
  const cols = Math.max(1, columns.length);

  // Portrait gives the title a band of its own; landscape sets it over the labels.
  const pad = short * 0.045;
  const band = portrait && title ? H * 0.14 : 0;
  const labelW = W * (portrait ? 0.31 : 0.34);
  const gap = short * 0.012;
  const stripW = (W - labelW - gap * (cols - 1) - (portrait ? gap : pad)) / cols;
  const stripH = H - band;
  const headH = stripH * (portrait ? 0.13 : 0.22);
  const rowH = (stripH - headH - stripH * 0.03) / Math.max(1, rows.length);
  const middle = (index: number) => headH + rowH * (index + 0.5);
  const punchAt = (row: number, col: number) =>
    startAtSeconds + row * rowStaggerSeconds + col * T.cellStagger;

  const heading = fitBlock({
    text: title ?? "",
    maxWidth: portrait ? W - pad * 2 : labelW - pad * 1.6,
    maxHeight: portrait ? band * 0.72 : headH * 0.8,
    maxSize: short * 0.16,
    lineHeight: 0.95,
    width: display,
  });
  const names = rows.map((row) =>
    fitBlock({
      text: row.label,
      maxWidth: labelW - pad * (portrait ? 1.2 : 1.6),
      maxHeight: rowH * 0.8,
      maxSize: short * 0.058,
      maxLines: portrait ? 5 : 3,
      lineHeight: 1.05,
      width: label,
    }),
  );
  const nameSize = Math.min(...names.map((name) => name.size));
  const cellSize = Math.min(
    rowH * 0.5,
    short * 0.075,
    ...rows.flatMap((row) =>
      row.cells
        .filter((cell): cell is string => typeof cell === "string")
        .map((cell) => (stripW * 0.88) / Math.max(0.01, display(cell))),
    ),
  );
  const columnSize = Math.min(
    headH * 0.42,
    short * 0.1,
    ...columns.map((column) => (stripW * 0.84) / Math.max(0.01, display(column))),
  );
  const hole = Math.min(rowH * 0.34, stripW * 0.3);
  const shown = enterProgress(t, 0.05, 0.45, EASING_SETTLE);
  const gone = leaveProgress(t, holdSeconds, 0.05, 0.3);
  const lastPunch = punchAt(rows.length - 1, cols - 1);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, whiteSpace: "nowrap", overflow: "hidden" }}>
      {title ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: 0,
            height: portrait ? band : headH,
            display: "flex",
            alignItems: "center",
            fontSize: heading.size,
            fontWeight: 800,
            lineHeight: 0.95,
            letterSpacing: `${POSTER_TRACKING}em`,
          }}
        >
          <div style={{ clipPath: `inset(0 ${(1 - shown * (1 - gone)) * 100}% -20% 0)` }}>
            {heading.lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>
      ) : null}

      {rows.map((row, r) => {
        const read = enterProgress(t, punchAt(r, 0) - 0.16, 0.36, EASING_SETTLE) * (1 - gone);
        return (
          <div
            key={`${row.label}-${r}`}
            style={{
              position: "absolute",
              left: portrait ? pad * 0.7 : pad,
              top: band + headH + rowH * r,
              height: rowH,
              display: "flex",
              alignItems: "center",
              fontSize: nameSize,
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.025em",
              clipPath: `inset(0 ${(1 - read) * 100}% 0 0)`,
            }}
          >
            <div>
              {names[r].lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
        );
      })}

      {columns.map((column, c) => {
        const lit = c === highlightColumn;
        const tone = lit ? accentColor : stripColor;
        const color = inkOn(tone);
        const down = enterProgress(t, T.strip + c * T.stripStagger, T.stripFor, EASING_SETTLE);
        const fall = leaveProgress(t, holdSeconds, (cols - 1 - c) * 0.06, T.exitFor);
        const since = (r: number) => t - punchAt(r, c);
        // Each punch knocks the strip down a touch.
        const knock = rows.reduce((sum, row, r) => {
          const age = since(r);
          return row.cells[c] === false && age > 0 ? sum + Math.exp(-age * 16) * rowH * 0.07 : sum;
        }, 0);
        const creep = Math.max(0, t - lastPunch) * short * 0.0012 * (c % 2 === 0 ? 1 : -1);
        const x = labelW + c * (stripW + gap);
        const holes = rows.map((row, r) => ({
          x: stripW / 2,
          // Room above the strip, so the knock never shows its top edge.
          y: rowH + middle(r),
          r: row.cells[c] === false && since(r) >= 0 ? hole : 0,
        }));
        const y = (down - 1) * H * 1.05 + fall * H * 1.15 + knock + creep;

        return (
          <div
            key={`${column}-${c}`}
            style={{ position: "absolute", left: x, top: band, width: stripW, height: stripH, translate: `0 ${y}px` }}
          >
            <div
              style={{
                position: "absolute",
                top: portrait && title ? 0 : -rowH,
                width: stripW,
                height: stripH + rowH * 2,
                background: tone,
                clipPath: `path(evenodd, "${punchedPath(
                  stripW,
                  stripH + rowH * 2,
                  portrait && title ? holes.map((item) => ({ ...item, y: item.y - rowH })) : holes,
                )}")`,
              }}
            />
            <div
              style={{
                position: "absolute",
                width: stripW,
                height: headH,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                textAlign: "center",
                color,
                fontSize: columnSize,
                fontWeight: 800,
                lineHeight: 1,
                letterSpacing: `${POSTER_TRACKING}em`,
              }}
            >
              {column}
              {lit && highlightLabel ? (
                <div
                  style={{
                    marginTop: columnSize * 0.12,
                    fontSize: Math.min(short * 0.045, (stripW * 0.86) / label(highlightLabel)),
                    fontWeight: 600,
                    letterSpacing: "-0.025em",
                  }}
                >
                  {highlightLabel}
                </div>
              ) : null}
            </div>
            {rows.map((row, r) => {
              const cell = row.cells[c];
              const age = since(r);
              if (cell === undefined || age <= 0) return null;
              if (cell === false) {
                // The piece that was punched out drops away.
                const dropped = 3.2 * H * age * age;
                return middle(r) + dropped < H * 1.3 ? (
                  <div
                    key={r}
                    style={{
                      position: "absolute",
                      left: stripW / 2 - hole + (c % 2 === 0 ? -1 : 1) * age * stripW * 0.25,
                      top: middle(r) - hole + dropped,
                      width: hole * 2,
                      height: hole * 2,
                      borderRadius: "50%",
                      background: tone,
                      transform: `rotateX(${age * 260}deg)`,
                      boxShadow: `0 0 0 ${short * 0.002}px ${field}`,
                    }}
                  />
                ) : null;
              }
              const drawn = enterProgress(t, punchAt(r, c), 0.3, EASING_SETTLE);
              return (
                <div
                  key={r}
                  style={{
                    position: "absolute",
                    top: headH + rowH * r,
                    width: stripW,
                    height: rowH,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color,
                    fontSize: cellSize,
                    fontWeight: 800,
                    lineHeight: 1,
                    letterSpacing: `${POSTER_TRACKING}em`,
                    clipPath: typeof cell === "string" ? `inset(0 ${(1 - drawn) * 50}%)` : undefined,
                  }}
                >
                  {cell === true ? (
                    <svg width={hole * 1.9} height={hole * 1.9} viewBox="0 0 24 24" fill="none">
                      <path
                        d="M3 13l6 6L21.5 5.5"
                        stroke={color}
                        strokeWidth={4}
                        pathLength={1}
                        strokeDasharray="1 2"
                        strokeDashoffset={1 - drawn}
                      />
                    </svg>
                  ) : (
                    cell
                  )}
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
 * Every column is a solid strip, and every "no" is punched clean out of it, so
 * what a plan is missing is the first thing you see. The holes are real: the
 * background shows through, including a transparent one.
 */
export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  columns = DEFAULT_COLUMNS,
  rows = DEFAULT_ROWS,
  title = "What you get",
  highlightColumn = 1,
  highlightLabel = "Most picked",
  startAtSeconds = 0.6,
  rowStaggerSeconds = 0.26,
  holdSeconds,
  accentColor = POSTER.red,
  stripColor,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  speed = 1,
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.gold);
  const ground = groundOf(field, theme);

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, startAtSeconds + rows.length * rowStaggerSeconds + 0.6],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.8] as const]),
      ]}
    >
      <TableBody
        {...{ columns, rows, title, highlightColumn, highlightLabel, startAtSeconds, rowStaggerSeconds }}
        {...{ accentColor, field, ground, fontFamily, holdSeconds, speed }}
        stripColor={stripColor ?? inkOn(ground)}
      />
    </PosterFrame>
  );
};
