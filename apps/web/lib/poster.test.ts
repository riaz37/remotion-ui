import { describe, expect, it } from "vitest";
import { countTo } from "../registry/bases/default/lib/chart-utils";
import {
  balanceLines,
  contrast,
  fitBlock,
  inkOn,
  POSTER,
  readableOn,
} from "../registry/bases/default/lib/poster";

/** Fixed-advance stand-in for text measurement. */
const width = (text: string) => text.length * 0.5;

describe("poster colours", () => {
  it("picks readable ink for any background format", () => {
    expect(inkOn(POSTER.teal)).toBe(POSTER.ink);
    expect(inkOn(POSTER.ink)).toBe(POSTER.paper);
    expect(inkOn("rgb(10, 20, 60)")).toBe(POSTER.paper);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
  });

  it("refuses a candidate that would not read", () => {
    expect(readableOn(POSTER.gold, POSTER.paper)).toBe(POSTER.ink);
    expect(readableOn(POSTER.red, POSTER.paper)).toBe(POSTER.paper);
  });
});

describe("poster type fitting", () => {
  const copy = "why most product videos lose half their audience";

  it("never drops, splits or overfills", () => {
    for (const count of [1, 2, 3, 4]) {
      const lines = balanceLines(copy, count, width);
      expect(lines.length).toBeLessThanOrEqual(count);
      expect(lines.join(" ")).toBe(copy);
    }
    expect(balanceLines("", 2, width)).toEqual([]);
  });

  it("stays inside the box", () => {
    const { lines, size } = fitBlock({
      text: copy, maxWidth: 800, maxHeight: 200, maxSize: 300, maxLines: 3, lineHeight: 1, width,
    });
    expect(Math.max(...lines.map(width)) * size).toBeLessThanOrEqual(800.01);
    expect(lines.length * size).toBeLessThanOrEqual(200.01);
  });
});

describe("countTo", () => {
  it("counts in the precision it lands on", () => {
    expect(countTo(124000, 0.977)).toBe(121000);
    expect(countTo(124000, 1)).toBe(124000);
    expect(countTo(42, 0.5)).toBe(21);
    expect(countTo(4.8, 0.5)).toBe(2.4);
    expect(countTo(0, 0.5)).toBe(0);
  });
});
