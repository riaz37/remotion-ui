import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  fitBlock,
  inkOn,
  POSTER,
  POSTER_FONT,
  POSTER_TRACKING,
  PosterFrame,
  textEm,
} from "@/remotion/lib/poster";
import { EASING_CUT_OUT, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type FaqItem = {
  question: string;
  answer: string;
};

export type FaqAccordionProps = {
  items?: FaqItem[];
  /** Cover page, shown before the first question. Omit to start on the first question. */
  title?: string;
  /** Indices of `items` to show, one page each, in this order. */
  openOrder?: number[];
  /** Second the first page turns. */
  startAtSeconds?: number;
  /** Seconds each question has before its page turns. */
  openEverySeconds?: number;
  /** How long a page takes to turn. */
  transitionSeconds?: number;
  /**
   * Seconds before the last page turns too, leaving the background. Omit to
   * hold, which is right inside a `TransitionSeries`, where the transition
   * covers the tail.
   */
  holdSeconds?: number;
  /** Colour of every other page, starting with the cover. */
  accentColor?: string;
  /** Colour of the pages in between, and what is left when the last page turns. */
  backgroundColor?: string;
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  theme?: "dark" | "light";
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_ITEMS: FaqItem[] = [
  {
    question: "Do I own the components?",
    answer: "Yes. The CLI copies the source into your repo, so every component is yours to edit and ships with no runtime dependency on us.",
  },
  {
    question: "Can I render on my own machine?",
    answer: "Renders run wherever Remotion runs: your laptop, your CI, or a container you control.",
  },
  {
    question: "What happens when a component updates?",
    answer: "Re-run the add command and review the diff. Nothing changes in your project until you accept it.",
  },
];

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Second page `index` turns away, given whether a cover comes first. */
export function turnsAt(index: number, covered: boolean, startAt: number, every: number): number {
  return covered ? startAt + index * every : startAt + (index + 1) * every;
}

type Page = { kind: "cover"; text: string } | { kind: "item"; item: FaqItem; number: number };

type BodyProps = Required<
  Pick<FaqAccordionProps, "startAtSeconds" | "openEverySeconds" | "transitionSeconds" | "accentColor" | "fontFamily" | "speed">
> &
  Pick<FaqAccordionProps, "holdSeconds"> & { pages: Page[]; field: string };

const FlipBody: React.FC<BodyProps> = ({
  pages,
  startAtSeconds,
  openEverySeconds,
  transitionSeconds,
  accentColor,
  field,
  fontFamily,
  holdSeconds,
  speed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const pad = short * 0.07;
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.025);
  const covered = pages[0]?.kind === "cover";
  const questions = pages.filter((page) => page.kind === "item").length;
  const last = pages.length - 1;

  const turn = (index: number) => {
    const at = index === last ? holdSeconds : turnsAt(index, covered, startAtSeconds, openEverySeconds);
    return at === undefined ? 0 : enterProgress(t, at, transitionSeconds, EASING_CUT_OUT);
  };
  // A page starts its own beats as the one above it is turning away.
  const opens = (index: number) =>
    index === 0 ? (covered ? 0 : startAtSeconds - 0.4) : turnsAt(index - 1, covered, startAtSeconds, openEverySeconds) + transitionSeconds * 0.5;

  return (
    <AbsoluteFill style={{ background: field, fontFamily, overflow: "hidden", whiteSpace: "nowrap" }}>
      {pages
        .map((page, index) => {
          const tone = index % 2 === 0 ? accentColor : field;
          const ink = inkOn(tone);
          const turned = turn(index);
          if (turned >= 1) return null;
          if (page.kind === "cover") {
            const cover = fitBlock({
              text: page.text,
              maxWidth: W - pad * 2,
              maxHeight: H * 0.7,
              maxSize: H * 0.4,
              maxLines: 4,
              lineHeight: 0.98,
              width: display,
            });
            return { index, turned, tone, body: (
              <AbsoluteFill style={{ justifyContent: "center", padding: `0 ${pad}px`, color: ink }}>
                <div style={{ fontSize: cover.size, fontWeight: 800, lineHeight: 0.98, letterSpacing: `${POSTER_TRACKING}em` }}>
                  {cover.lines.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              </AbsoluteFill>
            ) };
          }

          const start = opens(index);
          const settle = enterProgress(t, start + 0.4, 0.55, EASING_SETTLE);
          const asked = fitBlock({
            text: page.item.question,
            maxWidth: W - pad * 2,
            maxHeight: H * 0.28,
            maxSize: short * 0.16,
            maxLines: 4,
            lineHeight: 1,
            width: display,
          });
          const large = Math.min(
            (W - pad * 2) / Math.max(0.01, ...asked.lines.map(display)),
            (H * 0.62) / asked.lines.length,
          );
          const size = mix(large, asked.size, settle);
          const height = asked.lines.length * size;
          const answer = fitBlock({
            text: page.item.answer,
            maxWidth: W - pad * 2,
            maxHeight: H - pad * 2.6 - asked.lines.length * asked.size - short * 0.05,
            maxSize: short * 0.075,
            maxLines: 9,
            lineHeight: 1.18,
            width: label,
          });
          const folio = `${page.number} / ${questions}`;
          return { index, turned, tone, body: (
            <AbsoluteFill style={{ color: ink }}>
              <div
                style={{
                  position: "absolute",
                  left: pad,
                  top: mix((H - height) / 2, pad, settle),
                  fontSize: size,
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: `${POSTER_TRACKING}em`,
                }}
              >
                {asked.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: pad,
                  top: pad + asked.lines.length * asked.size + pad * 0.6,
                  fontSize: answer.size,
                  fontWeight: 600,
                  lineHeight: 1.18,
                  letterSpacing: "-0.025em",
                }}
              >
                {answer.lines.map((line, n) => (
                  <div
                    key={`${line}-${n}`}
                    style={{
                      clipPath: `inset(-10% ${(1 - enterProgress(t, start + 0.7 + n * 0.09, 0.4, EASING_SETTLE)) * 100}% -20% 0)`,
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
              <div
                style={{
                  position: "absolute",
                  right: pad,
                  bottom: pad * 0.7,
                  fontSize: Math.min(short * 0.048, (W * 0.3) / label(folio)),
                  fontWeight: 600,
                  letterSpacing: "-0.025em",
                }}
              >
                {folio}
              </div>
            </AbsoluteFill>
          ) };
        })
        .filter((page): page is NonNullable<typeof page> => page !== null)
        // The page on top is drawn last.
        .reverse()
        .map(({ index, turned, tone, body }) => (
          <AbsoluteFill
            key={index}
            style={{
              background: tone,
              transformOrigin: "center top",
              transform: turned > 0 ? `perspective(${H * 2.2}px) rotateX(${turned * 100}deg)` : undefined,
              backfaceVisibility: "hidden",
            }}
          >
            {body}
            {/* The page underneath sits in the shadow of the one turning over it. */}
            {index > 0 && turn(index - 1) < 1 ? (
              <AbsoluteFill style={{ background: POSTER.ink, opacity: (1 - turn(index - 1)) * 0.35 }} />
            ) : null}
          </AbsoluteFill>
        ))}
    </AbsoluteFill>
  );
};

/**
 * A flip chart. Each question takes a page to itself, shrinks to the top to
 * make room for its answer, and then the page turns up over the top edge to
 * the next one.
 */
export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  items = DEFAULT_ITEMS,
  title = "Questions people ask",
  openOrder = [0, 1, 2],
  startAtSeconds = 0.8,
  openEverySeconds = 2,
  transitionSeconds = 0.5,
  accentColor = POSTER.gold,
  backgroundColor,
  fontFamily = POSTER_FONT,
  theme,
  holdSeconds,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const chosen = openOrder.filter((index) => items[index] !== undefined);
  const pages: Page[] = [
    ...(title ? [{ kind: "cover", text: title } as const] : []),
    ...chosen.map((index, n) => ({ kind: "item", item: items[index], number: n + 1 }) as const),
  ];
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[]}>
      <FlipBody
        {...{ pages, startAtSeconds, openEverySeconds, transitionSeconds, accentColor, field, fontFamily, holdSeconds, speed }}
      />
    </PosterFrame>
  );
};
