import type { CSSProperties } from "react";
import { markEmphasis } from "./text-emphasis";
import { EASING_CUT_OUT, EASING_ENTER, drift, enterProgress } from "./timing";

/** Seconds one letter takes to rise, and the gap to the next. */
const LETTER_FOR = 0.36;
const LETTER_STAGGER = 0.017;
/** Longest a whole line may spend starting letters, so a paragraph still lands. */
const MAX_SPREAD = 1.3;
/** Past this share of an exit the content is off its mark and may fade. */
const EXIT_FADE_FROM = 0.6;
/** Seconds one word's mark takes to draw, and the gap to the next. */
const MARK_FOR = 0.32;
const MARK_STAGGER = 0.16;

const letterStagger = (text: string) =>
  Math.min(LETTER_STAGGER, MAX_SPREAD / Math.max(1, Array.from(text).length));

/** When the last letter of `text` lands, in seconds after the first one starts. */
export function riseSeconds(text: string): number {
  return LETTER_FOR + Math.max(0, Array.from(text).length - 1) * letterStagger(text);
}

export type RiseMark = {
  /** Phrase inside the text. Case-insensitive; may span a line break. */
  phrase?: string;
  /** `underline` draws a bar under the phrase, `marker` sweeps a block over it. */
  kind: "underline" | "marker";
  color: string;
  /** Colour of the letters under a marker. */
  ink?: string;
  /** When the mark starts, in seconds. */
  at: number;
};

export type RiseTextProps = {
  /** Newlines are honoured. */
  text: string;
  /** Current time in seconds, already multiplied by the scene's speed. */
  now: number;
  /** When the first letter starts, in seconds. */
  at: number;
  mark?: RiseMark;
};

/** The mark over one word. It sits outside the rise mask, so it is never cut. */
const WordMark: React.FC<{ word: string; mark: RiseMark; progress: number; joins: boolean }> = ({
  word,
  mark,
  progress,
  joins,
}) => {
  const right = joins ? "-0.28em" : mark.kind === "marker" ? "-0.1em" : 0;
  if (mark.kind === "underline") {
    return (
      <span
        style={{
          position: "absolute",
          left: 0,
          right,
          bottom: "-0.05em",
          height: "0.07em",
          background: mark.color,
          transformOrigin: "left center",
          scale: `${progress} 1`,
        }}
      />
    );
  }
  return (
    <span
      style={{
        position: "absolute",
        inset: `0.04em ${typeof right === "string" ? right : "0"} -0.04em -0.1em`,
        paddingLeft: "0.1em",
        background: mark.color,
        color: mark.ink,
        clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
      }}
    >
      <span style={{ position: "absolute", top: "-0.04em", left: "0.1em" }}>{word}</span>
    </span>
  );
};

/**
 * A line that rises letter by letter out of its own mask, with no overshoot.
 *
 * Each word is a mask with room under the baseline, so descenders are never
 * cut, and words wrap as a whole. Screen readers get the plain text.
 */
export const RiseText: React.FC<RiseTextProps> = ({ text, now, at, mark }) => {
  const stagger = letterStagger(text);
  const marks = markEmphasis(text.replace(/\s+/g, " ").trim(), mark?.phrase);
  let index = 0;
  let wordCount = 0;
  return (
    <span aria-label={text} role="text">
      {text.split(/(\s+)/).map((word, wordIndex) => {
        if (/^\s*$/.test(word)) {
          index += word.length;
          if (word.includes("\n")) return <br key={wordIndex} />;
          return word ? " " : null;
        }
        const marked = marks[wordCount];
        const next = marks[wordCount + 1];
        wordCount += 1;
        const body = (
          <span
            key={wordIndex}
            aria-hidden
            style={{
              display: "inline-flex",
              overflow: "hidden",
              verticalAlign: "top",
              padding: "0.08em 0.06em 0.22em",
              margin: "-0.08em -0.06em -0.22em",
            }}
          >
            {Array.from(word).map((letter, letterIndex) => {
              const start = at + index * stagger;
              index += 1;
              const rise = enterProgress(now, start, LETTER_FOR, EASING_ENTER);
              return (
                <span
                  key={letterIndex}
                  style={{ display: "inline-block", translate: `0 ${(1 - rise) * 130}%` }}
                >
                  {letter}
                </span>
              );
            })}
          </span>
        );
        if (!mark || !marked?.marked) return body;
        return (
          <span
            key={wordIndex}
            aria-hidden
            style={{
              position: "relative",
              display: "inline-block",
              whiteSpace: "nowrap",
              verticalAlign: "top",
              color: mark.kind === "underline" ? mark.color : undefined,
            }}
          >
            {body}
            <WordMark
              word={word}
              mark={mark}
              joins={Boolean(next?.marked) && !/\n/.test(text.split(/(\s+)/)[wordIndex + 1] ?? "")}
              progress={enterProgress(
                now,
                mark.at + marked.order * MARK_STAGGER,
                MARK_FOR,
                EASING_ENTER,
              )}
            />
          </span>
        );
      })}
    </span>
  );
};

/** The house gold, and the shade of it that stays readable as text on paper. */
const GOLD = "#E8B86D";
const GOLD_ON_PAPER = "#8F5A12";

/**
 * Accent for text and thin strokes. The default gold is a fill colour: on the
 * light theme it is too pale to read, so it darkens there. Any other accent is
 * the caller's choice and passes through.
 */
export function accentInk(accent: string, theme: "dark" | "light"): string {
  return theme === "light" && accent.toUpperCase() === GOLD ? GOLD_ON_PAPER : accent;
}

/**
 * Style for a scene's content group: a slow push while it holds, then an exit
 * that accelerates up and out. It stays solid until it is moving fast, because
 * a group that only dims reads as the video fading, not as the scene leaving.
 */
export function sceneBodyStyle({
  frame,
  fps,
  height,
  exit,
}: {
  frame: number;
  fps: number;
  height: number;
  /** Linear 0-1 across the exit window. */
  exit: number;
}): CSSProperties {
  const leave = EASING_CUT_OUT(exit);
  return {
    scale: drift(frame, fps, 0.012),
    translate: `0 ${-leave * height * 0.6}px`,
    opacity: leave <= EXIT_FADE_FROM ? 1 : 1 - (leave - EXIT_FADE_FROM) / (1 - EXIT_FADE_FROM),
  };
}
