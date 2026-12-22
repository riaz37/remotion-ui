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
import { EASING_SETTLE, enterProgress } from "@/remotion/lib/timing";

export type SearchResult = {
  title: string;
  /** Path or source line under the title. */
  detail?: string;
  /**
   * Relevance, 0 to 1. Results arrive in the order given, then re-rank by
   * score, so a low-scoring first arrival visibly falls.
   */
  score: number;
};

export type SearchResultsPopulateProps = {
  /** Text typed into the field. */
  query?: string;
  results?: SearchResult[];
  /** Faint prompt before the first character lands. */
  placeholder?: string;
  /** Line above the list. `{n}` is replaced with the result count. */
  countLabel?: string;
  /** Tag pinned to the top result once the list settles. */
  topLabel?: string;
  /** Typing rate for the query. */
  charsPerSecond?: number;
  /** Seconds the bar runs between the query and the first row. */
  searchSeconds?: number;
  /** Seconds before the list wipes off. Omit to hold. */
  holdSeconds?: number;
  /** Colour of the search bar, the score bars and the top tag. */
  accentColor?: string;
  backgroundColor?: string;
  theme?: "dark" | "light";
  /** Any loaded font family with a heavy weight. */
  fontFamily?: string;
  /** Animation speed multiplier. */
  speed?: number;
};

const DEFAULT_RESULTS: SearchResult[] = [
  { title: "Slide transition between scenes", detail: "docs/transitions/slide", score: 0.64 },
  { title: "Cross-fade two compositions", detail: "docs/transitions/fade", score: 0.98 },
  { title: "Audio ducking under voiceover", detail: "docs/audio/ducking", score: 0.41 },
  { title: "Wipe with a custom mask", detail: "docs/transitions/wipe", score: 0.71 },
  { title: "Timing a transition to a beat", detail: "guides/beat-sync", score: 0.55 },
];
const TYPE_AT = 0.35;
const ARRIVE_EVERY = 0.16;
const RERANK_FOR = 0.6;
const EXIT_FOR = 0.4;

/** Each result's slot after re-ranking: 0 is the top. Ties keep arrival order. */
export function rankOf(results: SearchResult[]): number[] {
  const order = results.map((r, i) => ({ score: r.score, i })).sort((a, b) => b.score - a.score || a.i - b.i);
  return results.map((_, i) => order.findIndex((o) => o.i === i));
}

/** Beat times for a query of `length` characters. */
export function searchBeats(length: number, charsPerSecond: number, searchSeconds: number, count: number) {
  const typed = TYPE_AT + length / Math.max(1, charsPerSecond);
  const rows = typed + searchSeconds;
  const rerank = rows + count * ARRIVE_EVERY + 0.35;
  return { typed, rows, rerank, tag: rerank + RERANK_FOR };
}

type BodyProps = Required<Omit<SearchResultsPopulateProps, "backgroundColor" | "theme" | "holdSeconds">> & { holdSeconds?: number; field: string };

const SearchBody: React.FC<BodyProps> = ({ query, results, placeholder, countLabel, topLabel, charsPerSecond, searchSeconds, holdSeconds, accentColor, field, fontFamily, speed }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = (frame / fps) * speed;
  const short = Math.min(W, H);
  const ink = inkOn(field);
  const display = (s: string) => textEm(s, fontFamily);
  const small = (s: string) => textEm(s, fontFamily, 600, -0.02);
  const pad = short * 0.08;
  const colW = Math.min(W - pad * 2, short * 1.6);
  const left = (W - colW) / 2;
  const beats = searchBeats(query.length, charsPerSecond, searchSeconds, results.length);
  const rank = rankOf(results);

  // The query takes a second line before it takes smaller type.
  const queryFit = fitBlock({ text: query || placeholder, maxWidth: colW - short * 0.04, maxHeight: short * 0.22, maxSize: short * 0.09, maxLines: 2, lineHeight: 1.15, width: display });
  const querySize = queryFit.size;
  const typed = Math.max(0, Math.min(query.length, Math.floor((t - TYPE_AT) * charsPerSecond)));
  const stroke = Math.max(3, short * 0.007);
  const fieldH = queryFit.lines.length * querySize * 1.15 + short * 0.02 + stroke;
  const countSize = short * 0.045;
  const listTop = pad + fieldH + short * 0.05 + countSize * 1.5;
  const rowH = Math.min(short * 0.2, (H - listTop - pad) / Math.max(1, results.length));
  const detailSize = short * 0.045;
  const titleRoom = rowH * 0.84 - detailSize * 1.25;
  // A shared cap: a long title wraps or shrinks only itself.
  const titles = results.map((r) => fitBlock({ text: r.title, maxWidth: colW * 0.78, maxHeight: Math.max(short * 0.05, r.detail ? titleRoom : rowH * 0.84), maxSize: Math.min(short * 0.07, Math.max(short * 0.045, titleRoom / 1.1)), maxLines: 2, lineHeight: 1.08, width: display }));
  const searching = t >= beats.typed && t < beats.rows + 0.1;
  const rerank = enterProgress(t, beats.rerank, RERANK_FOR, EASING_SETTLE);
  const tagIn = enterProgress(t, beats.tag, 0.35, EASING_SETTLE);
  const leave = leaveProgress(t, holdSeconds, 0, EXIT_FOR);
  const arrive = enterProgress(t, 0.05, 0.45, EASING_SETTLE);
  const sweep = ((t - beats.typed) / 0.7) % 1;
  const shown = results.filter((_, i) => t >= beats.rows + i * ARRIVE_EVERY).length;

  return (
    <AbsoluteFill style={{ fontFamily, color: ink, whiteSpace: "nowrap", clipPath: `inset(0 ${(1 - arrive) * 100}% 0 ${leave * 100}%)` }}>
      <div style={{ position: "absolute", left, top: pad, width: colW, height: fieldH }}>
        <div style={{ fontSize: querySize, fontWeight: 800, lineHeight: 1.15, letterSpacing: `${POSTER_TRACKING}em`, color: typed ? ink : mixColor(ink, field, 0.6) }}>
          {typed
            ? (() => {
                let left2 = typed;
                return queryFit.lines.map((line, i) => {
                  const shown = line.slice(0, Math.max(0, left2));
                  left2 -= line.length + 1;
                  return shown ? <div key={i} style={{ display: "inline" }}>{i > 0 ? <br /> : null}{shown}</div> : null;
                });
              })()
            : placeholder}
          {t < beats.typed + 0.2 && Math.floor(t * 2.6) % 2 === 0 ? <span style={{ display: "inline-block", width: stroke * 1.5, height: querySize * 0.85, background: ink, marginLeft: querySize * 0.06, verticalAlign: "-0.1em" }} /> : null}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: stroke, background: ink }} />
        {searching ? <div style={{ position: "absolute", bottom: -stroke, height: stroke * 3, width: colW * 0.3, left: interpolate(sweep, [0, 1], [-colW * 0.3, colW]), background: accentColor }} /> : null}
      </div>
      {shown > 0 ? (
        <div style={{ position: "absolute", left, top: pad + fieldH + short * 0.05, fontSize: countSize, fontWeight: 600, letterSpacing: "-0.02em" }}>{countLabel.replace("{n}", String(shown))}</div>
      ) : null}
      {results.map((r, i) => {
        const at = beats.rows + i * ARRIVE_EVERY;
        const inP = enterProgress(t, at, 0.35, EASING_SETTLE);
        if (inP <= 0) return null;
        // Arrival slot is the order the index streamed them; the rank slot is by score.
        const y = listTop + interpolate(rerank, [0, 1], [i, rank[i]]) * rowH;
        const top = rank[i] === 0;
        const fit = titles[i];
        const titleSize = Math.max(short * 0.045, fit.size);
        return (
          <div key={r.title + i} style={{ position: "absolute", left, top: y, width: colW, height: rowH, borderTop: `${Math.max(2, short * 0.004)}px solid ${ink}`, clipPath: `inset(0 ${(1 - inP) * 100}% 0 0)` }}>
            <div style={{ position: "absolute", left: 0, top: rowH * 0.08, fontSize: titleSize, fontWeight: 800, lineHeight: 1.08, letterSpacing: `${POSTER_TRACKING}em` }}>
              {fit.lines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
            {r.detail ? <div style={{ position: "absolute", left: 0, top: rowH * 0.08 + fit.lines.length * titleSize * 1.08 + rowH * 0.02, fontSize: Math.min(detailSize, (colW * 0.7) / Math.max(0.01, small(r.detail))), fontWeight: 600, letterSpacing: "-0.02em", opacity: 0.75 }}>{r.detail}</div> : null}
            <div style={{ position: "absolute", right: 0, top: rowH * 0.2, width: colW * 0.16, height: short * 0.022, background: mixColor(field, ink, 0.12) }}>
              <div style={{ width: `${Math.max(0, Math.min(1, r.score)) * inP * 100}%`, height: "100%", background: accentColor }} />
            </div>
            {top && tagIn > 0 ? (
              <div style={{ position: "absolute", right: 0, top: rowH * 0.2 + short * 0.04, padding: `${short * 0.006}px ${short * 0.015}px`, background: accentColor, color: inkOn(accentColor), fontSize: short * 0.045, fontWeight: 800, letterSpacing: `${POSTER_TRACKING}em`, clipPath: `inset(0 0 0 ${(1 - tagIn) * 100}%)` }}>{topLabel}</div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * A search that answers. The query is typed large, a bar runs under it while
 * the index works, and results arrive in the order they stream back, each
 * with its score. Then the list re-ranks by score in one move, so a weak
 * early arrival visibly falls, and the top result is tagged. With
 * `holdSeconds` it wipes off.
 */
export const SearchResultsPopulate: React.FC<SearchResultsPopulateProps> = ({
  query = "transition between scenes",
  results = DEFAULT_RESULTS,
  placeholder = "Search the docs",
  countLabel = "{n} results",
  topLabel = "Best match",
  charsPerSecond = 30,
  searchSeconds = 0.34,
  holdSeconds,
  accentColor = POSTER.red,
  backgroundColor,
  theme = "light",
  fontFamily = POSTER_FONT,
  speed = 1,
}) => {
  const field = backgroundColor ?? (theme === "dark" ? POSTER.ink : POSTER.paper);
  const beats = searchBeats(query.length, charsPerSecond, searchSeconds, results.length);
  return (
    <PosterFrame background={field} fontFamily={fontFamily} speed={speed} blur={[[beats.rerank + 0.05, beats.rerank + RERANK_FOR * 0.6]]}>
      <SearchBody {...{ query, results, placeholder, countLabel, topLabel, charsPerSecond, searchSeconds, holdSeconds, accentColor, field, fontFamily, speed }} />
    </PosterFrame>
  );
};
