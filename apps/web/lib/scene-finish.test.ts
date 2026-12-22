import { describe, expect, it } from "vitest";
import { longestCount } from "../registry/bases/default/lib/chart-utils";
import { accentInk, riseSeconds } from "../registry/bases/default/lib/scene-finish";
import { fitLines } from "../registry/bases/default/lib/text-fit-utils";

const box = { maxWidth: 1600, maxHeight: 600, maxFontSize: 300 };

describe("fitLines", () => {
  it.each([
    "Ship",
    "Make the first second count",
    "Why most product videos lose half their audience before anything has happened on screen",
    "Donaudampfschifffahrtsgesellschaft update",
  ])("keeps every word and stays inside the box: %s", (text) => {
    const { lines, fontSize } = fitLines({ text, ...box });
    expect(lines.join(" ")).toBe(text);
    expect(fontSize).toBeGreaterThan(0);
    expect(lines.length * fontSize * 1.06).toBeLessThanOrEqual(box.maxHeight);
    for (const line of lines) {
      expect(line.length * fontSize * 0.56).toBeLessThanOrEqual(box.maxWidth);
    }
  });

  it("honours written line breaks", () => {
    expect(fitLines({ text: "One\nTwo words", ...box }).lines).toEqual(["One", "Two words"]);
  });

  it("does not throw on empty text", () => {
    expect(fitLines({ text: "", ...box }).lines.join("")).toBe("");
  });
});

describe("riseSeconds", () => {
  it("caps how long a paragraph takes to start", () => {
    expect(riseSeconds("Short line")).toBeCloseTo(0.36 + 9 * 0.017);
    expect(riseSeconds("a".repeat(400))).toBeLessThan(1.7);
  });
});

describe("accentInk", () => {
  it("darkens only the default gold, and only on paper", () => {
    expect(accentInk("#e8b86d", "light")).not.toBe("#e8b86d");
    expect(accentInk("#E8B86D", "dark")).toBe("#E8B86D");
    expect(accentInk("#ff0055", "light")).toBe("#ff0055");
  });
});

describe("longestCount", () => {
  it("sees the decimals a count passes through", () => {
    const compact = (value: number) =>
      value === 124000 ? "124K" : `${(value / 1000).toFixed(1)}K`;
    expect(longestCount(0, 124000, compact)).toBe("121.1K".length);
  });
});
