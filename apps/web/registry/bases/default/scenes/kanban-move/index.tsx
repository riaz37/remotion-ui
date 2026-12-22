import { useMemo } from "react";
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
import { EASING_CUT_IN, EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type KanbanCard = {
  title: string;
  /** Small line under the title: an issue key, an owner, an estimate. */
  meta?: string;
  /** Column the card starts in, as an index into `columns`. */
  column: number;
  /** Colour of a mark at the card's leading edge. Omit for no mark. */
  tint?: string;
  /** The one move this card makes. Omit for cards that stay put. */
  moveTo?: number;
  /** Second the move starts. Required when `moveTo` is set. */
  moveAtSeconds?: number;
};

export type KanbanMoveProps = {
  columns?: string[];
  cards?: KanbanCard[];
  /** How long one card takes to cross from column to column. */
  moveSeconds?: number;
  /** Seconds between each card's arrival during the opening stagger. */
  dealStaggerSeconds?: number;
  /** Seconds before the columns drop out of frame. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the last column, the one work ends up in. */
  accentColor?: string;
  /** One colour per column; a card takes the colour of the column it is in. Overrides `accentColor`. */
  columnColors?: string[];
  backgroundColor?: string;
  /** Paper or ink page when `backgroundColor` is not set. */
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_COLUMNS = ["Backlog", "In progress", "Shipped"];

const DEFAULT_CARDS: KanbanCard[] = [
  { title: "Caption presets", meta: "RUI-218 · Ana", column: 0 },
  { title: "Render queue retries", meta: "RUI-204 · Piotr", column: 0, moveTo: 1, moveAtSeconds: 0.95 },
  { title: "Waveform atom", meta: "RUI-231 · Dai", column: 0 },
  { title: "Timeline scrubber", meta: "RUI-190 · Ana", column: 1, moveTo: 2, moveAtSeconds: 1.72 },
  { title: "Theme tokens", meta: "RUI-177 · Kit", column: 1 },
  { title: "Export presets", meta: "RUI-166 · Dai", column: 2 },
];

const DEAL_FOR = 0.5;
const EXIT_FOR = 0.42;

/** 0 before a card's move, 1 after, eased in between. Cards that stay put are always 0. */
export function moveProgress(card: KanbanCard, t: number, moveSeconds: number): number {
  if (card.moveTo === undefined || card.moveTo === card.column) return 0;
  return enterProgress(t, card.moveAtSeconds ?? 0, Math.max(0.01, moveSeconds), EASING_SETTLE);
}

/**
 * Each column's cards in stacking order: the ones that start there, then the
 * ones that arrive, in the order they arrive.
 */
export function columnOrder(cards: KanbanCard[], columnCount: number): number[][] {
  return Array.from({ length: columnCount }, (_, column) => {
    const starters = cards.flatMap((card, i) => (card.column === column ? [i] : []));
    const arrivals = cards
      .flatMap((card, i) => (card.moveTo === column && card.column !== column ? [i] : []))
      .sort((a, b) => (cards[a].moveAtSeconds ?? 0) - (cards[b].moveAtSeconds ?? 0));
    return [...starters, ...arrivals];
  });
}

/** A card's share of a column at `move`: whole before it leaves, whole after it arrives. */
const presence = (card: KanbanCard, column: number, move: number) =>
  card.column === column ? (card.moveTo === undefined || card.moveTo === column ? 1 : 1 - move) : move;

type BodyProps = Required<Pick<KanbanMoveProps, "columns" | "cards" | "moveSeconds" | "dealStaggerSeconds" | "fontFamily" | "speed">> & {
  colors: string[];
  field: string;
  holdSeconds?: number;
};

const BoardBody: React.FC<BodyProps> = ({ columns, cards, moveSeconds, dealStaggerSeconds, colors, field, holdSeconds, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (text: string) => textEm(text, fontFamily);
  const label = (text: string) => textEm(text, fontFamily, 600, -0.02);
  const count = Math.max(1, columns.length);
  const valid = useMemo(
    () => cards.filter((card) => card.column >= 0 && card.column < count).map((card) => (card.moveTo !== undefined && (card.moveTo < 0 || card.moveTo >= count) ? { ...card, moveTo: undefined } : card)),
    [cards, count],
  );
  const order = useMemo(() => columnOrder(valid, count), [valid, count]);

  const pad = short * 0.045;
  const rule = Math.max(2, short * 0.005);
  const colW = W / count;
  // Narrow columns (four or more in portrait) give the cards more of their width.
  const inner = colW - Math.min(pad * 1.4, colW * 0.1);
  const cardPad = Math.min(pad * 0.45, colW * 0.045);
  const headCap = short * 0.07;
  const headSize = Math.min(headCap, ...columns.map((name) => (inner * 0.78) / Math.max(0.01, display(name))));
  const headH = headSize * 1.25 + pad * 1.2;
  const gap = pad * 0.45;
  const room = H - headH - pad * 1.4;

  // Every card is sized once; the board shrinks the type together if the
  // fullest column, before or after the moves, would overflow.
  const sizeCards = (cap: number) =>
    valid.map((card) => {
      const title = fitBlock({ text: card.title, maxWidth: inner - cardPad * 2, maxHeight: cap * 8.4, maxSize: cap, maxLines: 8, lineHeight: 1.05, width: display });
      const meta = card.meta
        ? fitBlock({ text: card.meta, maxWidth: inner - cardPad * 2, maxHeight: short, maxSize: Math.max(short * 0.04, title.size * 0.55), maxLines: 2, lineHeight: 1.3, width: label })
        : undefined;
      return { title, meta, h: cardPad * 2 + title.lines.length * title.size * 1.05 + (meta ? meta.lines.length * meta.size * 1.3 : 0) };
    });
  const tallest = (sized: { h: number }[]) =>
    Math.max(
      ...[0, 1].map((m) => Math.max(...order.map((list, column) => list.reduce((sum, i) => sum + presence(valid[i], column, m) * (sized[i].h + gap), 0)))),
    );
  const first = sizeCards(short * 0.062);
  const sized = tallest(first) > room ? sizeCards((short * 0.062 * room) / tallest(first)) : first;

  const slotY = (column: number, index: number) =>
    order[column]
      .slice(0, order[column].indexOf(index))
      .reduce((sum, i) => sum + presence(valid[i], column, moveProgress(valid[i], t, moveSeconds)) * (sized[i].h + gap), 0);

  return (
    <AbsoluteFill style={{ background: field, color: ink, fontFamily, overflow: "hidden", whiteSpace: "nowrap", scale: 1 + t * 0.005 }}>
      {columns.map((name, column) => {
        const drop = leaveProgress(t, holdSeconds, column * 0.07, EXIT_FOR);
        const here = order[column].reduce((sum, i) => sum + presence(valid[i], column, moveProgress(valid[i], t, moveSeconds)), 0);
        const color = colors[column];
        return (
          <div key={`${name}-${column}`} style={{ position: "absolute", left: column * colW, top: drop * H, width: colW, height: H }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: colW - (column < count - 1 ? rule : 0),
                height: headH,
                background: color,
                color: inkOn(color),
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: `0 ${pad * 0.7}px`,
                boxSizing: "border-box",
                clipPath: `inset(0 0 ${(1 - enterProgress(t, column * 0.08, 0.5, EASING_SETTLE)) * 100}% 0)`,
              }}
            >
              <span style={{ fontSize: headSize, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em` }}>{name}</span>
              <span style={{ fontSize: headSize * 0.8, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{Math.round(here)}</span>
            </div>
            {column < count - 1 ? (
              <div style={{ position: "absolute", right: 0, top: 0, width: rule, height: H * enterProgress(t, 0, 0.6, EASING_SETTLE), background: ink }} />
            ) : null}
          </div>
        );
      })}

      {valid.map((card, i) => {
        const move = moveProgress(card, t, moveSeconds);
        const to = card.moveTo ?? card.column;
        const deal = enterProgress(t, 0.2 + order[card.column].indexOf(i) * dealStaggerSeconds + card.column * dealStaggerSeconds, DEAL_FOR, EASING_CUT_IN);
        // Sideways first, then down into its slot.
        const across = enterProgress(move, 0, 0.7);
        const down = enterProgress(move, 0.3, 0.7);
        const fromY = slotY(card.column, i);
        const toY = slotY(to, i);
        const x = (card.column + (to - card.column) * across) * colW + (colW - rule - inner) / 2;
        const y = headH + pad * 0.7 + fromY + (toY - fromY) * down - (1 - deal) * (H * 0.4);
        const homeColumn = move < 0.5 ? card.column : to;
        const drop = leaveProgress(t, holdSeconds, homeColumn * 0.07, EXIT_FOR);
        const { title, meta, h } = sized[i];
        // One copy per column, each clipped to that column, so the card
        // changes colour exactly as it crosses the line.
        return (
          <div key={`${card.title}-${i}`} style={{ position: "absolute", left: x, top: y + drop * H, width: inner, height: h, opacity: deal > 0 ? 1 : 0 }}>
            {colors.map((color, column) => {
              const left = column * colW - x;
              const right = x + inner - (column + 1) * colW;
              if (left >= inner || right >= inner) return null;
              return (
                <div
                  key={column}
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: color,
                    color: inkOn(color),
                    padding: cardPad,
                    boxSizing: "border-box",
                    clipPath: `inset(0 ${Math.max(0, right)}px 0 ${Math.max(0, left)}px)`,
                  }}
                >
                  {card.tint ? <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: pad * 0.18, background: card.tint }} /> : null}
                  <div style={{ fontSize: title.size, fontWeight: 800, lineHeight: 1.05, letterSpacing: `${POSTER_TRACKING * 0.7}em` }}>
                    {title.lines.map((line) => (
                      <div key={line}>{line}</div>
                    ))}
                  </div>
                  {meta ? (
                    <div style={{ fontSize: meta.size, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" }}>
                      {meta.lines.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Column colours: the page's own shade for the first, then gold and red, and the accent for the last. */
export function boardColors(field: string, count: number, accent: string): string[] {
  const middle = [POSTER.gold, POSTER.red, POSTER.teal];
  return Array.from({ length: count }, (_, i) =>
    i === 0 && count > 1 ? mixColor(field, inkOn(field), 0.14) : i === count - 1 ? accent : middle[(i - 1) % middle.length],
  );
}

/**
 * A board where work moves. Each column has its colour, and a card wears the
 * colour of the column it is in: when one moves, it slides across and changes
 * colour exactly as it crosses the line, then drops into the end of the list
 * while the cards it left close the gap. On the way out the columns drop out of
 * frame one after another.
 */
export const KanbanMove: React.FC<KanbanMoveProps> = ({
  columns = DEFAULT_COLUMNS,
  cards = DEFAULT_CARDS,
  moveSeconds = 0.62,
  dealStaggerSeconds = 0.08,
  accentColor = POSTER.teal,
  columnColors,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
  holdSeconds,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const fallback = boardColors(field, columns.length, accentColor);
  const colors = columns.map((_, i) => columnColors?.[i] ?? fallback[i]);
  const blur = cards.flatMap((card) =>
    card.moveTo !== undefined && card.moveAtSeconds !== undefined ? [[card.moveAtSeconds, card.moveAtSeconds + moveSeconds * 0.6] as const] : [],
  );
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={blur}>
      <BoardBody {...{ columns, cards, moveSeconds, dealStaggerSeconds, colors, field, holdSeconds, fontFamily, speed }} />
    </PosterFrame>
  );
};
