import { Video } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { getMediaObjectFitStyle, isVideoSource, type MediaFit } from "@/remotion/lib/media-utils";
import {
  fitBlock,
  inkOn,
  leaveProgress,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  readableOn,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type BRollItem = {
  src: string;
  /** Label on the print while it is on top. */
  title?: string;
  /** Second line under the label. */
  caption?: string;
  fit?: MediaFit;
  /** Colour of the print's border. Defaults to the palette cycle. */
  backgroundColor?: string;
};

export type BRollStackProps = {
  items?: BRollItem[];
  /** Headline beside the pile. */
  title?: string;
  /** Short line above the headline. */
  kicker?: string;
  /** Supporting line under the headline. */
  caption?: string;
  /** Second the first print lands. */
  startAtSeconds?: number;
  /** Seconds between prints. The pile keeps cycling through `items`. */
  shotSeconds?: number;
  /** Seconds before the pile is swept off the frame. Omit to hold. */
  holdSeconds?: number;
  /** Aspect the prints are cut to. */
  aspect?: number;
  backgroundColor?: string;
  /** Kicker colour, where it reads. */
  accentColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const BORDERS = [POSTER.red, POSTER.teal, POSTER.gold];
const THROW_FOR = 0.5;
const EXIT_FOR = 0.5;
/** Prints under the top one that stay drawn. */
const KEEP = 3;

/** Where print `n` comes from and how it lies once it lands. */
export function throwOf(n: number): { fromX: number; fromY: number; fromRotate: number; rotate: number; x: number; y: number } {
  const side = n % 2 === 0 ? 1 : -1;
  const jitter = ((n * 37) % 11) / 10 - 0.5;
  return {
    fromX: 0.9 + jitter * 0.3,
    fromY: side * (0.7 + jitter * 0.2),
    fromRotate: side * 24,
    rotate: side * (3 + Math.abs(jitter) * 4),
    x: jitter * 0.06,
    y: -side * 0.03,
  };
}

/** The prints in flight or on the pile at second `t`, oldest first. */
export function printsOnPile(t: number, start: number, every: number): number[] {
  if (t < start) return [];
  const top = Math.floor((t - start) / Math.max(0.05, every));
  return Array.from({ length: Math.min(top + 1, KEEP + 1) }, (_, i) => top - Math.min(top, KEEP) + i);
}

const DEFAULT_ITEMS: BRollItem[] = [];

type BodyProps = Required<Pick<BRollStackProps, "items" | "startAtSeconds" | "shotSeconds" | "aspect" | "fontFamily" | "speed">> &
  Pick<BRollStackProps, "title" | "kicker" | "caption" | "holdSeconds"> & { field: string; accent: string };

const StackBody: React.FC<BodyProps> = ({ items, title, kicker, caption, startAtSeconds, shotSeconds, holdSeconds, aspect, field, accent, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const portrait = H > W;
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const label = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.07;
  const hasText = Boolean(title || kicker || caption);
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);

  // Text column on the left (top in portrait); the pile takes the rest.
  const textW = hasText ? (portrait ? W - pad * 2 : (W - pad * 3) * 0.42) : 0;
  const textMaxH = portrait ? H * 0.3 : H - pad * 2;
  const head = title ? fitBlock({ text: title, maxWidth: textW, maxHeight: textMaxH * 0.6, maxSize: short * 0.11, maxLines: 4, width: display }) : undefined;
  const kick = kicker ? fitBlock({ text: kicker, maxWidth: textW, maxHeight: short * 0.06, maxSize: short * 0.048, maxLines: 1, width: label }) : undefined;
  const cap = caption ? fitBlock({ text: caption, maxWidth: textW, maxHeight: short * 0.16, maxSize: short * 0.05, maxLines: 3, lineHeight: 1.2, width: label }) : undefined;
  const textH = (kick ? kick.size * 1.4 : 0) + (head ? head.lines.length * head.size * 1.02 : 0) + (cap ? cap.lines.length * cap.size * 1.2 + short * 0.025 : 0);

  const area = portrait
    ? { x: pad, y: hasText ? pad + textH + pad : pad, w: W - pad * 2, h: H - (hasText ? pad * 3 + textH : pad * 2) }
    : { x: hasText ? pad * 2 + textW : pad, y: pad, w: hasText ? W - pad * 3 - textW : W - pad * 2, h: H - pad * 2 };
  // Room for the tilt and the label hanging off the print's foot.
  const printW = Math.min(area.w * 0.86, area.h * 0.78 * aspect);
  const printH = printW / aspect;
  const border = short * 0.016;
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2 - short * 0.03;
  const prints = items.length ? printsOnPile(t, startAtSeconds, shotSeconds) : [];
  const sweep = interpolate(leave, [0, 1], [0, W + printW]);

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap" }}>
      {hasText ? (
        <div style={{ position: "absolute", left: pad, top: portrait ? pad : 0, width: textW, height: portrait ? textH : H, display: "flex", flexDirection: "column", justifyContent: "center", translate: `${-leave * (textW + pad * 2)}px 0`, scale: `${drift(frame, fps, 0.008)}`, transformOrigin: "0% 50%" }}>
          {kick ? <div style={{ fontSize: kick.size, fontWeight: 600, lineHeight: 1.4, color: readableOn(field, accent), letterSpacing: "-0.02em" }}>{kick.lines[0]}</div> : null}
          {head ? (
            <div style={{ fontSize: head.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
              {head.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {cap ? (
            <div style={{ marginTop: short * 0.025, fontSize: cap.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              {cap.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {prints.map((n) => {
        const item = items[n % items.length];
        const lands = startAtSeconds + n * shotSeconds;
        const land = enterProgress(t, lands, THROW_FOR, EASING_SETTLE);
        const fly = enterProgress(t, lands, THROW_FOR * 0.8, EASING_CUT_IN);
        const th = throwOf(n);
        const x = cx + th.x * area.w + interpolate(fly, [0, 1], [th.fromX * W, 0]) + sweep;
        const y = cy + th.y * area.h + interpolate(fly, [0, 1], [th.fromY * H, 0]);
        const rotate = interpolate(land, [0, 1], [th.fromRotate, th.rotate]);
        const color = item.backgroundColor ?? BORDERS[n % BORDERS.length];
        const style = { ...getMediaObjectFitStyle(item.fit ?? "cover"), scale: `${drift(frame - lands * fps, fps, 0.02)}` };
        const isTop = n === prints[prints.length - 1];
        const tagIn = isTop ? enterProgress(t, lands + THROW_FOR * 0.7, 0.35, EASING_SETTLE) : 0;
        const tagW = printW * 0.9;
        const tagTitle = item.title ? fitBlock({ text: item.title, maxWidth: tagW, maxHeight: short * 0.12, maxSize: short * 0.06, maxLines: 2, width: display }) : undefined;
        const tagCap = item.caption ? fitBlock({ text: item.caption, maxWidth: tagW, maxHeight: short * 0.06, maxSize: short * 0.045, maxLines: 1, width: label }) : undefined;
        return (
          <div key={n} style={{ position: "absolute", left: x - printW / 2, top: y - printH / 2, width: printW, height: printH, rotate: `${rotate}deg` }}>
            <div style={{ position: "absolute", inset: -border, background: color }} />
            <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: POSTER.ink }}>
              {isVideoSource(item.src) ? <Video src={item.src} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={style} /> : <Img src={item.src} style={style} />}
            </div>
            {tagIn > 0 && (tagTitle || tagCap) ? (
              <div style={{ position: "absolute", left: -border, top: printH + border * 0.2, padding: `${short * 0.012}px ${short * 0.02}px`, background: color, color: inkOn(color), clipPath: `inset(0 0 ${(1 - tagIn) * 100}% 0)` }}>
                {tagTitle ? (
                  <div style={{ fontSize: tagTitle.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em` }}>
                    {tagTitle.lines.map((line) => (
                      <div key={line}>{line}</div>
                    ))}
                  </div>
                ) : null}
                {tagCap ? <div style={{ fontSize: tagCap.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em" }}>{tagCap.lines[0]}</div> : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Supporting shots thrown onto a pile like prints on a table. Each one flies
 * in from the edge spinning, lands at its own tilt on top of the last, and
 * its label drops out of its border. The pile keeps cycling through the
 * shots; with `holdSeconds` it is swept off the frame.
 */
export const BRollStack: React.FC<BRollStackProps> = ({
  items = DEFAULT_ITEMS,
  title,
  kicker,
  caption,
  startAtSeconds = 0.25,
  shotSeconds = 1.1,
  holdSeconds,
  aspect = 4 / 3,
  backgroundColor,
  accentColor = POSTER.red,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const throws = Array.from({ length: 12 }, (_, n) => [startAtSeconds + n * shotSeconds, startAtSeconds + n * shotSeconds + THROW_FOR * 0.6] as const);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={throws}>
      <StackBody {...{ items, title, kicker, caption, startAtSeconds, shotSeconds, holdSeconds, aspect, field, fontFamily, speed }} accent={accentColor} />
    </PosterFrame>
  );
};
