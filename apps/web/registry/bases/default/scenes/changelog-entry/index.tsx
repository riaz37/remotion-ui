import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  balanceLines,
  fitBlock,
  inkOn,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import {
  drift,
  EASING_CUT_IN,
  EASING_CUT_OUT,
  EASING_SETTLE,
  enterProgress,
} from "@/remotion/lib/timing";

export type ChangeKind = "added" | "fixed" | "changed" | "removed";

export type ChangeRow = {
  kind: ChangeKind;
  text: string;
};

export type ChangelogEntryProps = {
  /** Version string. Its digits roll over like an odometer. */
  version?: string;
  /** Date opposite the version. */
  date?: string;
  /** One line about the release, under the date. */
  summary?: string;
  changes?: ChangeRow[];
  /** Colour of the label per kind. */
  kindColors?: Partial<Record<ChangeKind, string>>;
  /** Second the first change arrives. */
  startAtSeconds?: number;
  /** Seconds between changes. */
  staggerSeconds?: number;
  /**
   * Seconds the finished entry holds before it leaves. Omit to leave it up
   * for the rest of the scene.
   */
  holdSeconds?: number;
  /** The block that writes each addition. Defaults to the text colour. */
  accentColor?: string;
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Ink or paper background. Without it the entry sits on gold. */
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_CHANGES: ChangeRow[] = [
  { kind: "added", text: "Caption presets for nine languages" },
  { kind: "added", text: "Render API webhooks on job completion" },
  { kind: "fixed", text: "Retry backoff no longer stalls the queue" },
  { kind: "changed", text: "Theme tokens moved to a single source" },
  { kind: "removed", text: "Legacy waveform atom" },
];

const KIND_LABEL: Record<ChangeKind, string> = {
  added: "Added",
  fixed: "Fixed",
  changed: "Changed",
  removed: "Removed",
};

/** Beat plan in seconds. Row times come from the props. */
const T = {
  rollFor: 0.75,
  /** The version starts shrinking this long before the first change. */
  moveLead: 0.44,
  rowFor: 0.36,
  /** The verb plays out this long after its line arrived. */
  actAfter: 0.42,
  actFor: 0.4,
  exitFor: 0.4,
} as const;

const LINE = 1.06;
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Digits roll up to their value. Everything else stands still. */
const Odometer: React.FC<{ text: string; t: number; width: (text: string) => number }> = ({
  text,
  t,
  width,
}) => (
  <>
    {Array.from(text).map((char, i) => {
      if (!/\d/.test(char)) return <span key={i}>{char}</span>;
      const steps = 4 + Math.min(i, 8);
      const roll = enterProgress(t, 0.05 + i * 0.05, T.rollFor, EASING_SETTLE);
      return (
        <span
          key={i}
          style={{
            display: "inline-block",
            height: "1em",
            width: `${width(char)}em`,
            clipPath: "inset(0 -0.04em)",
          }}
        >
          <span style={{ display: "block", transform: `translateY(${-roll * steps}em)` }}>
            {Array.from({ length: steps + 1 }, (_, step) => (
              <span key={step} style={{ display: "block", height: "1em", width: 0, marginLeft: "50%" }}>
                <span style={{ display: "inline-block", transform: "translateX(-50%)" }}>
                  {(Number(char) - steps + step + 20) % 10}
                </span>
              </span>
            ))}
          </span>
        </span>
      );
    })}
  </>
);

/** A line that does what its verb says. */
const ActedLine: React.FC<{
  kind: ChangeKind;
  lines: string[];
  size: number;
  ink: string;
  accent: string;
  arrive: number;
  act: number;
}> = ({ kind, lines, size, ink, accent, arrive, act }) => {
  const base: CSSProperties = {
    position: "relative",
    display: "inline-block",
    fontSize: size,
    fontWeight: 800,
    letterSpacing: `${POSTER_TRACKING}em`,
    lineHeight: LINE,
    whiteSpace: "nowrap",
  };
  const copy: ReactNode = lines.map((line) => <div key={line}>{line}</div>);

  if (kind === "added") {
    return (
      <div style={{ ...base, clipPath: `inset(-10% ${(1 - arrive) * 100}% -10% 0)` }}>
        {copy}
        <span
          style={{
            position: "absolute",
            inset: "-4% -1%",
            background: accent,
            transformOrigin: "right",
            transform: `scaleX(${1 - act})`,
          }}
        />
      </div>
    );
  }
  if (kind === "fixed") {
    return (
      <div
        style={{
          ...base,
          opacity: arrive > 0 ? 1 : 0,
          transformOrigin: "left bottom",
          transform: `translateY(${(1 - arrive) * -60}%) rotate(${mix(5, 0, act)}deg)`,
        }}
      >
        {copy}
      </div>
    );
  }
  if (kind === "changed") {
    return (
      <div style={{ ...base, overflow: "hidden", padding: "0.06em 0.04em 0.16em", margin: "-0.06em -0.04em -0.16em" }}>
        <div
          style={{
            opacity: arrive,
            color: "transparent",
            WebkitTextStroke: `${size * 0.025}px ${ink}`,
            transform: `translateY(${-act * 125}%)`,
          }}
        >
          {copy}
        </div>
        <div style={{ position: "absolute", inset: "0.06em 0.04em 0", transform: `translateY(${(1 - act) * 125}%)` }}>
          {copy}
        </div>
      </div>
    );
  }
  return (
    <div
      style={{
        ...base,
        opacity: arrive > 0 ? mix(1, 0.55, act) : 0,
        transformOrigin: "left center",
        transform: `translateX(${(1 - arrive) * 110}%) scale(${mix(1, 0.84, act)})`,
      }}
    >
      {lines.map((line, i) => (
        <div key={line} style={{ position: "relative", width: "fit-content" }}>
          {line}
          <span
            style={{
              position: "absolute",
              left: "-1%",
              right: "-1%",
              top: "50%",
              height: "0.09em",
              background: ink,
              transformOrigin: "left",
              transform: `scaleX(${Math.min(1, Math.max(0, act * lines.length - i))})`,
            }}
          />
        </div>
      ))}
    </div>
  );
};

type BodyProps = Required<
  Pick<
    ChangelogEntryProps,
    "version" | "date" | "summary" | "changes" | "startAtSeconds" | "staggerSeconds" | "fontFamily" | "speed"
  >
> &
  Pick<ChangelogEntryProps, "kindColors" | "holdSeconds"> & { field: string; accent: string };

const EntryBody: React.FC<BodyProps> = ({
  version,
  date,
  summary,
  changes,
  kindColors,
  startAtSeconds,
  staggerSeconds,
  holdSeconds,
  accent,
  field,
  fontFamily,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);

  const pad = W * (portrait ? 0.06 : 0.035);
  const inner = W - pad * 2;
  const versionEm = display(version);
  const big = Math.min(inner / versionEm, H * 0.7);
  const small = Math.min(portrait ? W * 0.2 : H * 0.17, (inner * (portrait ? 0.66 : 0.5)) / versionEm);
  const moveAt = startAtSeconds - T.moveLead;
  const cutAt = moveAt + 0.27;
  const moved =
    t < cutAt
      ? 0.15 * enterProgress(t, moveAt, 0.27, EASING_CUT_OUT)
      : mix(0.15, 1, enterProgress(t, cutAt, 0.5, EASING_SETTLE));

  // Header: version on the left, date and summary opposite or beneath it.
  const headTop = H * (portrait ? 0.055 : 0.05);
  const dateSize = Math.min(W, H) * (portrait ? 0.056 : 0.05);
  const aside = portrait ? inner : inner - small * versionEm - W * 0.05;
  const note = fitBlock({
    text: summary,
    maxWidth: aside,
    maxHeight: portrait ? H * 0.07 : small * 0.72,
    maxSize: dateSize,
    lineHeight: 1.2,
    width: label,
  });
  const noteHeight = summary ? note.lines.length * note.size * 1.2 : 0;
  const listTop = portrait
    ? headTop + small + (summary ? noteHeight + H * 0.015 : 0) + H * 0.025
    : headTop + small + H * 0.045;

  // Rows: one size for all of them, as large as the fullest row allows.
  const rowHeight = (H * (portrait ? 0.95 : 0.965) - listTop) / Math.max(1, changes.length);
  const tagSize = Math.min(Math.min(W, H) * 0.05, rowHeight * 0.4);
  const tagWidth = portrait
    ? 0
    : Math.max(...changes.map((change) => label(KIND_LABEL[change.kind]))) * tagSize + W * 0.02;
  const room = inner - tagWidth;
  const linesAt = (text: string, size: number) => {
    const count = Math.ceil((display(text) * size) / room);
    const fits = (n: number) =>
      balanceLines(text, n, display).every((line) => display(line) * size <= room + 0.5);
    return count <= 1 || fits(count) ? count : fits(count + 1) ? count + 1 : Infinity;
  };
  const tagSpace = portrait ? tagSize * 1.3 : 0;
  let size = Math.min(rowHeight * 0.66, Math.min(W, H) * 0.12);
  while (
    size > 12 &&
    changes.some((change) => linesAt(change.text, size) * size * LINE + tagSpace > rowHeight * 0.86)
  ) {
    size -= 1;
  }

  const leave = (order: number) =>
    holdSeconds === undefined ? 0 : enterProgress(t, holdSeconds + order * 0.03, T.exitFor, EASING_CUT_OUT);
  const asideIn = enterProgress(t, cutAt + 0.2, 0.5, EASING_SETTLE) * (1 - leave(changes.length));
  const textAlign = portrait ? "left" : "right";

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: drift(frame - ((cutAt + 0.5) * fps) / speed, fps / speed, 0.007),
          transformOrigin: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: pad,
            top: mix((H - big) / 2, headTop, moved),
            height: mix(big, small, moved),
            fontSize: mix(big, small, moved),
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: `${POSTER_TRACKING}em`,
            display: "flex",
            whiteSpace: "nowrap",
            clipPath: `inset(0 -5% ${leave(changes.length) * 100}% -5%)`,
          }}
        >
          <Odometer text={version} t={t} width={display} />
        </div>

        <div
          style={{
            position: "absolute",
            right: pad,
            top: headTop + (portrait ? (small - dateSize) / 2 : small * 0.08),
            fontSize: dateSize,
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacing: "-0.02em",
            opacity: asideIn,
          }}
        >
          {date}
        </div>
        <div
          style={{
            position: "absolute",
            left: portrait ? pad : undefined,
            right: portrait ? undefined : pad,
            top: portrait ? headTop + small + H * 0.015 : headTop + small * 0.08 + dateSize * 1.2,
            fontSize: note.size,
            fontWeight: 600,
            lineHeight: 1.2,
            letterSpacing: "-0.02em",
            whiteSpace: "nowrap",
            textAlign,
            opacity: asideIn,
          }}
        >
          {note.lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>

        {changes.map((change, i) => {
          const at = startAtSeconds + i * staggerSeconds;
          const arrive = enterProgress(t, at, T.rowFor, EASING_CUT_IN);
          const act = enterProgress(t, at + T.actAfter, T.actFor, EASING_SETTLE);
          const out = leave(changes.length - 1 - i);
          return (
            <div
              key={`${change.kind}-${i}`}
              style={{
                position: "absolute",
                left: pad,
                right: pad,
                top: listTop + i * rowHeight,
                height: rowHeight,
                display: "flex",
                flexDirection: portrait ? "column" : "row",
                alignItems: portrait ? "flex-start" : "center",
                justifyContent: portrait ? "center" : "flex-start",
                clipPath: out > 0 ? `inset(0 ${out * 110}% 0 -5%)` : undefined,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: Math.max(1, Math.min(W, H) * 0.0035),
                  background: ink,
                  transformOrigin: "left",
                  transform: `scaleX(${arrive})`,
                }}
              />
              <div
                style={{
                  width: portrait ? undefined : tagWidth,
                  flexShrink: 0,
                  color: kindColors?.[change.kind],
                  fontSize: tagSize,
                  fontWeight: 600,
                  lineHeight: 1.3,
                  letterSpacing: "-0.02em",
                  opacity: arrive,
                }}
              >
                {KIND_LABEL[change.kind]}
              </div>
              <ActedLine
                kind={change.kind}
                lines={balanceLines(change.text, linesAt(change.text, size), display)}
                size={size}
                ink={ink}
                accent={accent}
                arrive={arrive}
                act={act}
              />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * A release note that acts itself out. The version rolls over at full size and
 * shrinks to make room, then every line does what its verb says: additions are
 * written in, fixes are knocked straight, changes are swapped, removals are
 * struck out.
 */
export const ChangelogEntry: React.FC<ChangelogEntryProps> = ({
  version = "v2.4.0",
  date = "16 August",
  summary = "Captions, webhooks, and a queue that stops sulking.",
  changes = DEFAULT_CHANGES,
  kindColors,
  startAtSeconds = 1.42,
  staggerSeconds = 0.4,
  holdSeconds,
  accentColor,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  speed = 1,
}) => {
  const field =
    backgroundColor ?? (theme === "dark" ? POSTER.ink : theme === "light" ? POSTER.paper : POSTER.gold);
  const done = startAtSeconds + changes.length * staggerSeconds + T.actAfter + T.actFor;

  return (
    <PosterFrame
      background={field}
      fontFamily={fontFamily}
      speed={speed}
      blur={[
        [0, done],
        ...(holdSeconds === undefined ? [] : [[holdSeconds, holdSeconds + 0.8] as const]),
      ]}
    >
      <EntryBody
        {...{ version, date, summary, changes, kindColors, startAtSeconds, staggerSeconds, holdSeconds, field, fontFamily, speed }}
        accent={accentColor ?? inkOn(field)}
      />
    </PosterFrame>
  );
};
