export type FitHeadlineOptions = {
  text: string;
  maxWidth: number;
  maxFontSize: number;
  minFontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  fallbackWidth?: number;
};

export function fitHeadline({
  text,
  maxWidth,
  maxFontSize,
  minFontSize = 32,
}: FitHeadlineOptions): number {
  const longestLine = text
    .split(/\s+/)
    .reduce((longest, word) => Math.max(longest, word.length), 1);
  const estimatedCharacters = Math.max(longestLine, text.length * 0.56);
  const estimatedSize = maxWidth / Math.max(1, estimatedCharacters * 0.56);

  return Math.round(Math.max(minFontSize, Math.min(maxFontSize, estimatedSize)));
}

export type FitLinesOptions = {
  /** Newlines are honoured as written; otherwise the best break is chosen. */
  text: string;
  maxWidth: number;
  maxHeight: number;
  maxFontSize: number;
  lineHeight?: number;
  /** Average glyph advance in em. 0.56 is safe for a bold grotesque. */
  advance?: number;
};

function wrapAt(words: string[], target: number): string[] {
  return words.reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    return last !== undefined && last.length + 1 + word.length <= target
      ? [...lines.slice(0, -1), `${last} ${word}`]
      : [...lines, word];
  }, []);
}

/**
 * Breaks a headline into the lines that let it be set largest inside a box, so
 * short copy fills the frame and long copy still fits. Deterministic: it
 * estimates widths instead of measuring the DOM.
 */
export function fitLines({
  text,
  maxWidth,
  maxHeight,
  maxFontSize,
  lineHeight = 1.06,
  advance = 0.56,
}: FitLinesOptions): { lines: string[]; fontSize: number } {
  const sizeOf = (lines: string[]) => {
    const longest = Math.max(1, ...lines.map((line) => Array.from(line).length));
    return Math.min(
      maxFontSize,
      maxWidth / (longest * advance),
      maxHeight / (Math.max(1, lines.length) * lineHeight),
    );
  };

  if (text.includes("\n")) {
    const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
    return { lines, fontSize: Math.floor(sizeOf(lines)) };
  }

  const words = text.split(/\s+/).filter(Boolean);
  const longestWord = Math.max(1, ...words.map((word) => word.length));
  const length = Math.max(longestWord, words.join(" ").length);
  let best = { lines: [words.join(" ")], fontSize: 0, spread: Infinity };
  for (let target = longestWord; target <= length; target += 1) {
    const lines = wrapAt(words, target);
    const fontSize = sizeOf(lines);
    const widths = lines.map((line) => line.length);
    // Unequal lines only break ties: size always wins.
    const spread = Math.max(...widths) - Math.min(...widths) + lines.length;
    if (
      fontSize > best.fontSize + 0.5 ||
      (Math.abs(fontSize - best.fontSize) <= 0.5 && spread < best.spread)
    ) {
      best = { lines, fontSize, spread };
    }
  }
  return { lines: best.lines, fontSize: Math.floor(best.fontSize) };
}
