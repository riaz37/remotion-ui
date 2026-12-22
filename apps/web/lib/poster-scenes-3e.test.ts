import { describe, expect, it } from "vitest";
import { captionAt } from "../registry/bases/default/scenes/talking-head-layout";
import { highlightWords, typedChars } from "../registry/bases/default/scenes/comment-callout";
import { activeToken, wordsOf } from "../registry/bases/default/scenes/caption-scene";
import { columnHeight } from "../registry/bases/default/scenes/audiogram-scene";
import { landsAt, packetAt, tally } from "../registry/bases/default/scenes/data-flow-pipes";

describe("talking-head-layout captions", () => {
  it("reveals a word at a time and moves to the next line after a rest", () => {
    const lines = ["one two three", "four five"];
    expect(captionAt(lines, 0, 1, 0.5)).toEqual({ line: -1, words: 0 });
    expect(captionAt(lines, 1, 1, 0.5)).toEqual({ line: 0, words: 1 });
    expect(captionAt(lines, 2.1, 1, 0.5)).toEqual({ line: 0, words: 3 });
    expect(captionAt(lines, 3.3, 1, 0.5)).toEqual({ line: 1, words: 1 });
    expect(captionAt([], 3, 0, 0.5).line).toBe(-1);
  });
});

describe("comment-callout", () => {
  it("finds the highlighted words case-insensitively", () => {
    expect(highlightWords("Can you show how you BUILT that?", "how you built")).toEqual([3, 4, 5]);
    expect(highlightWords("Nothing here", "missing")).toEqual([]);
    expect(highlightWords("Anything", undefined)).toEqual([]);
  });

  it("types the reply a character at a time", () => {
    expect(typedChars("hello", 0, 1, 0.1)).toBe(0);
    expect(typedChars("hello", 1.25, 1, 0.1)).toBe(2);
    expect(typedChars("hello", 9, 1, 0.1)).toBe(5);
  });
});

describe("caption-scene", () => {
  const page = {
    text: "Clip the moment",
    startMs: 0,
    durationMs: 900,
    tokens: [
      { text: "Clip", fromMs: 0, toMs: 300 },
      { text: " the moment", fromMs: 300, toMs: 900 },
    ],
  };

  it("splits tokens into words that remember their token", () => {
    expect(wordsOf(page)).toEqual([
      { word: "Clip", token: 0 },
      { word: "the", token: 1 },
      { word: "moment", token: 1 },
    ]);
  });

  it("finds the page and token being spoken", () => {
    const next = { ...page, startMs: 1000, tokens: [{ text: "Next", fromMs: 1000, toMs: 1400 }] };
    expect(activeToken([page, next], 100)).toEqual({ page: 0, token: 0 });
    expect(activeToken([page, next], 400)).toEqual({ page: 0, token: 1 });
    expect(activeToken([page, next], 1200)).toEqual({ page: 1, token: 0 });
  });
});

describe("audiogram-scene skyline", () => {
  it("never goes flat and rises with the scene", () => {
    expect(columnHeight(0, 1)).toBeCloseTo(0.04);
    expect(columnHeight(2, 1)).toBe(1);
    expect(columnHeight(0.5, 0.5)).toBeCloseTo(0.25);
    expect(columnHeight(0.5, 0)).toBe(0);
  });
});

describe("data-flow-pipes relay", () => {
  it("counts the payloads each stage has handled", () => {
    expect(tally(0, 0, 3)).toBe(0);
    expect(tally(landsAt(1, 0), 0, 3)).toBe(2);
    expect(tally(landsAt(2, 3), 3, 3)).toBe(3);
  });

  it("puts a payload in the pipe after its last stage", () => {
    expect(packetAt(landsAt(0, 0) - 0.1, 0, 4)).toBeNull();
    const mid = packetAt(landsAt(0, 1) + 0.25, 0, 4);
    expect(mid?.hop).toBe(1);
    expect(mid?.progress).toBeCloseTo(0.5);
    expect(packetAt(landsAt(0, 3), 0, 4)).toBeNull();
  });
});
