import { Video } from "@remotion/media";
import { AbsoluteFill, Easing, Img, useCurrentFrame, useVideoConfig } from "remotion";
import {
  getMediaObjectFitStyle,
  isVideoSource,
  resolveMediaWindows,
  type MediaItem,
  type MediaWindow,
} from "@/remotion/lib/media-utils";
import {
  fitBlock,
  inkOn,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { drift, EASING_SETTLE, enterProgress, framesAtFps } from "@/remotion/lib/timing";

export type MediaSequenceProps = {
  items: MediaItem[];
  /** Length of an item that does not set its own `durationInFrames`. Defaults to 3s. */
  defaultDurationInFrames?: number;
  /** Seconds a colour slab takes to cross the frame between two shots. */
  wipeSeconds?: number;
  /** Chapter strip along the foot, showing which item is playing. */
  showProgress?: boolean;
  /** Colours the slabs cycle through. An item's `backgroundColor` wins for its own slab. */
  colors?: string[];
  /** Seen before the first slab has crossed. */
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_COLORS = [POSTER.red, POSTER.teal, POSTER.gold];
/** The slab moves fast and stops for nothing: an in-out curve, not a settle. */
const WIPE_EASE = Easing.bezier(0.65, 0, 0.35, 1);

/** Slab colour for item `index`. */
export function slabColor(items: MediaItem[], index: number, colors: string[]): string {
  const palette = colors.length ? colors : DEFAULT_COLORS;
  return items[index]?.backgroundColor ?? palette[index % palette.length];
}

/**
 * Which shot is on screen at second `t`, and how far the slab that brings it
 * in has got (0 to 1). The slab for item `i` is centred on the item's first
 * frame; the first item's slab starts at 0.
 */
export function wipeState(t: number, starts: number[], wipe: number): { index: number; progress: number } {
  const begin = (i: number) => (i === 0 ? 0 : starts[i] - wipe / 2);
  const index = starts.reduce((found, _, i) => (t >= begin(i) ? i : found), 0);
  return { index, progress: enterProgress(t, begin(index), wipe, WIPE_EASE) };
}

const Shot: React.FC<{ item: MediaWindow; t0: number; label: boolean; color: string; fontFamily: string; at: number }> = ({ item, t0, label, color, fontFamily, at }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const short = Math.min(W, H);
  const style = { ...getMediaObjectFitStyle(item.fit ?? "cover"), scale: `${drift(frame - t0 * fps, fps, 0.02) * 1.02}` };
  const pad = short * 0.06;
  const inner = short * 0.03;
  const maxW = Math.min(W - pad * 2, Math.max(short * 0.9, W * 0.5)) - inner * 2;
  const title = item.title ? fitBlock({ text: item.title, maxWidth: maxW, maxHeight: short * 0.17, maxSize: short * 0.075, maxLines: 2, width: (s) => textEm(s, fontFamily) }) : undefined;
  const caption = item.caption ? fitBlock({ text: item.caption, maxWidth: maxW, maxHeight: short * 0.11, maxSize: short * 0.046, maxLines: 2, lineHeight: 1.2, width: (s) => textEm(s, fontFamily, 600, -0.02) }) : undefined;
  const unroll = enterProgress(at, 0, 0.45, EASING_SETTLE);
  const ink = inkOn(color);

  return (
    <AbsoluteFill style={{ background: POSTER.ink }}>
      {isVideoSource(item.src) ? <Video src={item.src} muted loop fallbackOffthreadVideoProps={{ pauseWhenBuffering: true }} style={style} /> : <Img src={item.src} style={style} />}
      {label && (title || caption) ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            bottom: pad * 1.3,
            padding: inner,
            background: color,
            color: ink,
            fontFamily,
            whiteSpace: "nowrap",
            // The label is what the slab left behind: it unrolls from the left edge.
            clipPath: `inset(0 ${(1 - unroll) * 100}% 0 0)`,
          }}
        >
          {title ? (
            <div style={{ fontSize: title.size, fontWeight: 800, lineHeight: 1.02, letterSpacing: `${POSTER_TRACKING}em`, translate: `${(1 - unroll) * -short * 0.05}px 0` }}>
              {title.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
          {caption ? (
            <div style={{ marginTop: title ? inner * 0.4 : 0, fontSize: caption.size, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.02em", translate: `${(1 - unroll) * -short * 0.08}px 0` }}>
              {caption.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const SequenceBody: React.FC<Required<Omit<MediaSequenceProps, "defaultDurationInFrames" | "backgroundColor">> & { defaultFrames: number }> = ({ items, defaultFrames, wipeSeconds, showProgress, colors, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const windows = resolveMediaWindows(items, defaultFrames);
  if (windows.length === 0) return null;
  const starts = windows.map((w) => w.from / fps);
  const { index, progress } = wipeState(t, starts, wipeSeconds);
  const slabW = W * 0.34;
  // Left edge of the slab: it enters fully off the left and leaves fully off the right.
  const x = progress * (W + slabW) - slabW;
  const done = progress >= 1;
  const color = slabColor(items, index, colors);
  const settledAt = (i: number) => (i === 0 ? 0 : starts[i] - wipeSeconds / 2) + wipeSeconds * 0.75;
  const shot = (i: number, label: boolean) => (
    <Shot item={windows[i]} t0={starts[i] - wipeSeconds / 2} label={label} color={slabColor(items, i, colors)} fontFamily={fontFamily} at={t - settledAt(i)} />
  );
  const total = windows[windows.length - 1].from / fps + windows[windows.length - 1].durationInFrames / fps;
  const stripH = Math.max(3, short * 0.012);

  return (
    <AbsoluteFill>
      {index > 0 && !done ? shot(index - 1, true) : null}
      {/* The new shot exists only where the slab has already been. */}
      <AbsoluteFill style={{ clipPath: done ? undefined : `inset(0 ${Math.min(W, W - x)}px 0 0)` }}>{shot(index, true)}</AbsoluteFill>
      {!done ? <div style={{ position: "absolute", top: 0, bottom: 0, left: x, width: slabW, background: color }} /> : null}
      {showProgress && windows.length > 1 ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: stripH, display: "flex", gap: stripH }}>
          {windows.map((w, i) => {
            const from = w.from / fps;
            const fill = Math.min(1, Math.max(0, (t - from) / Math.max(0.01, w.durationInFrames / fps)));
            return (
              <div key={i} style={{ flex: w.durationInFrames / Math.max(1, total * fps), background: POSTER.ink, position: "relative" }}>
                <div style={{ position: "absolute", inset: 0, right: `${(1 - fill) * 100}%`, background: slabColor(items, i, colors) }} />
              </div>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * An edited run of full-bleed shots. A slab of colour crosses the frame
 * between two of them: the old shot is still ahead of it, the new one is
 * behind it, and the new shot's label unrolls from where the slab left. A
 * chapter strip along the foot fills through the shot that is playing. The
 * last shot holds.
 */
export const MediaSequence: React.FC<MediaSequenceProps> = ({
  items,
  defaultDurationInFrames,
  wipeSeconds = 0.7,
  showProgress = true,
  colors = DEFAULT_COLORS,
  backgroundColor = POSTER.paper,
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const { fps } = useVideoConfig();
  const defaultFrames = defaultDurationInFrames ?? framesAtFps(90, fps);
  const starts = resolveMediaWindows(items, defaultFrames).map((w) => w.from / fps);
  return (
    <PosterFrame background={backgroundColor} fontFamily={fontFamily} speed={speed} blur={starts.map((s, i) => [i === 0 ? 0 : s - wipeSeconds / 2, (i === 0 ? 0 : s - wipeSeconds / 2) + wipeSeconds] as const)}>
      <SequenceBody {...{ items, defaultFrames, wipeSeconds, showProgress, colors, fontFamily, speed }} />
    </PosterFrame>
  );
};
