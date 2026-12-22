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

export type FormField = {
  /** Label above the input. */
  label: string;
  /** Text typed into the field. */
  value: string;
  /** Faint text shown before the caret arrives. */
  placeholder?: string;
};

export type FormFillSequenceProps = {
  fields?: FormField[];
  /** Heading above the fields. Omit to show the fields alone. */
  title?: string;
  /** Line under the heading. */
  subtitle?: string;
  /** Button text while it waits. */
  submitLabel?: string;
  /** Button text once every field is filled. */
  successLabel?: string;
  /** Typing rate. A long value takes visibly longer than a short one. */
  charsPerSecond?: number;
  /** Seconds before the form wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the button once it fills. */
  accentColor?: string;
  /** Colour a field's line fills with once it is complete. */
  validColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_FIELDS: FormField[] = [
  { label: "Full name", value: "Ada Lovelace", placeholder: "Your name" },
  { label: "Work email", value: "ada@northstar.dev", placeholder: "you@company.com" },
  { label: "Team size", value: "12–40 people", placeholder: "Select a range" },
];
const START = 0.55;
const GAP = 0.25;
const FILL_FOR = 0.3;
const EXIT_FOR = 0.4;

/** When each field starts and finishes typing, in scene seconds. */
export function fieldTimes(fields: FormField[], charsPerSecond: number): { from: number; to: number }[] {
  const rate = Math.max(1, charsPerSecond);
  return fields.reduce<{ from: number; to: number }[]>((list, field) => {
    const from = list.length ? list[list.length - 1].to + GAP : START;
    return [...list, { from, to: from + field.value.length / rate }];
  }, []);
}

type BodyProps = Required<Omit<FormFillSequenceProps, "backgroundColor" | "theme" | "holdSeconds" | "title" | "subtitle">> &
  Pick<FormFillSequenceProps, "title" | "subtitle" | "holdSeconds"> & { field: string };

const FormBody: React.FC<BodyProps> = ({ fields, title, subtitle, submitLabel, successLabel, charsPerSecond, holdSeconds, accentColor, validColor, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.08;
  // Landscape sets the heading beside the form; portrait stacks them.
  const side = W > H * 1.2 && Boolean(title || subtitle);
  const headW = side ? (W - pad * 3) * 0.4 : Math.min(W - pad * 2, short * 1.4);
  const colW = side ? W - pad * 3 - headW : headW;
  const left = side ? pad * 2 + headW : (W - colW) / 2;
  const headLeft = side ? pad : left;
  const times = fieldTimes(fields, charsPerSecond);
  const allDone = times.length ? times[times.length - 1].to : START;

  const head = title ? fitBlock({ text: title, maxWidth: headW, maxHeight: side ? H * 0.5 : short * 0.2, maxSize: short * (side ? 0.13 : 0.1), maxLines: side ? 4 : 2, width: display }) : undefined;
  const sub = subtitle ? fitBlock({ text: subtitle, maxWidth: headW, maxHeight: short * 0.12, maxSize: short * 0.052, maxLines: 3, lineHeight: 1.2, width: small }) : undefined;
  const headH = (head ? head.lines.length * head.size * 1.02 : 0) + (sub ? sub.lines.length * sub.size * 1.2 + short * 0.015 : 0);
  const stackedHead = side ? 0 : headH + (headH ? short * 0.05 : 0);
  const labelSize = short * 0.045;
  const buttonH = short * 0.11;
  const room = H - pad * 2 - stackedHead - buttonH - short * 0.05;
  const rowH = Math.min(short * 0.2, room / Math.max(1, fields.length));
  const valueCap = Math.max(short * 0.045, Math.min(short * 0.085, (rowH - labelSize * 1.5) / 1.15));
  // A shared cap: a long value shrinks only itself.
  const values = fields.map((f) => fitBlock({ text: f.value || f.placeholder || " ", maxWidth: colW - short * 0.04, maxHeight: valueCap * 1.1, maxSize: valueCap, maxLines: 1, width: display }));
  const formH = stackedHead + rowH * fields.length + short * 0.05 + buttonH;
  const top = (H - formH) / 2;
  const headTop = side ? (H - headH) / 2 : top;
  const rowsTop = top + stackedHead;
  const stroke = Math.max(3, short * 0.006);

  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.05, 0.5, EASING_SETTLE);
  const press = enterProgress(t, allDone + 0.2, 0.45, EASING_SETTLE);
  const buttonInk = press > 0.5 ? inkOn(accentColor) : ink;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      {head || sub ? (
        <div style={{ position: "absolute", left: headLeft, top: headTop, width: headW }}>
          {head ? (
            <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
              {head.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {sub ? (
            <div style={{ marginTop: short * 0.015, fontSize: sub.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {sub.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {fields.map((f, i) => {
        const { from, to } = times[i];
        const typed = Math.max(0, Math.min(f.value.length, Math.floor((t - from) * charsPerSecond)));
        const active = t >= from - GAP && t < to + 0.05;
        const fill = enterProgress(t, to + 0.05, FILL_FOR, EASING_SETTLE);
        const caretOn = active && Math.floor(t * 2.6) % 2 === 0;
        const y = rowsTop + i * rowH;
        const valueSize = Math.max(short * 0.04, values[i].size);
        const lineY = labelSize * 1.5 + valueSize * 1.15;
        const text = typed > 0 ? f.value.slice(0, typed) : f.placeholder ?? "";
        const showPlaceholder = typed === 0;
        return (
          <div key={i} style={{ position: "absolute", left, top: y, width: colW, height: rowH }}>
            <div style={{ fontSize: labelSize, fontWeight: 600, lineHeight: 1.5, letterSpacing: "-0.02em" }}>{f.label}</div>
            {/* Once complete, the field's line fills upward into a slab behind the value. */}
            <div style={{ position: "absolute", left: 0, width: colW, top: lineY - (lineY - labelSize * 1.4) * fill, height: (lineY - labelSize * 1.4) * fill + (active ? stroke * 2 : stroke), background: fill > 0 ? validColor : ink }} />
            <div style={{ position: "absolute", left: short * 0.02, top: labelSize * 1.5, fontSize: valueSize, fontWeight: 800, lineHeight: 1.15, letterSpacing: `${POSTER_TRACKING}em`, color: fill > 0.5 ? inkOn(validColor) : showPlaceholder ? mixColor(ink, field, 0.6) : ink, display: "flex", alignItems: "center" }}>
              {text}
              {caretOn ? <span style={{ display: "inline-block", width: stroke * 1.5, height: valueSize * 0.9, background: ink, marginLeft: valueSize * 0.06 }} /> : null}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left, top: rowsTop + rowH * fields.length + short * 0.05, width: colW, height: buttonH, border: `${stroke}px solid ${ink}`, boxSizing: "border-box", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${press * 100}%`, background: accentColor }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: buttonInk, fontSize: Math.min(buttonH * 0.45, (colW * 0.9) / Math.max(0.01, display(press > 0.5 ? successLabel : submitLabel))), fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>
          {press > 0.5 ? successLabel : submitLabel}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * A form filled in front of the viewer. Each value is typed at its own pace;
 * when a field is complete its line fills up into a slab of colour behind the
 * value, and once all are done the button fills and changes its label. With
 * `holdSeconds` the form wipes off.
 */
export const FormFillSequence: React.FC<FormFillSequenceProps> = ({
  fields = DEFAULT_FIELDS,
  title = "Request access",
  subtitle,
  submitLabel = "Request access",
  successLabel = "You're on the list",
  charsPerSecond = 16,
  holdSeconds,
  accentColor = POSTER.red,
  validColor = POSTER.teal,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <FormBody {...{ fields, title, subtitle, submitLabel, successLabel, charsPerSecond, holdSeconds, accentColor, validColor, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
