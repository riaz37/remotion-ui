import { describe, expect, it } from "vitest";
import {
  groundOf,
  isOpaque,
  leaveProgress,
  placeWords,
  POSTER,
} from "../registry/bases/default/lib/poster";
import { stackHeights } from "../registry/bases/default/scenes/feature-list";
import { fullScale, previousValue } from "../registry/bases/default/scenes/stat-card";

const width = (text: string) => text.length * 0.5;

describe("see-through backgrounds", () => {
  it("only blurs over, and picks ink against, a solid colour", () => {
    expect(isOpaque(POSTER.red)).toBe(true);
    expect(isOpaque("transparent")).toBe(false);
    expect(isOpaque("rgba(0, 0, 0, 0.5)")).toBe(false);
    expect(groundOf(POSTER.teal, "dark")).toBe(POSTER.teal);
    expect(groundOf("transparent")).toBe(POSTER.ink);
    expect(groundOf("transparent", "light")).toBe(POSTER.paper);
  });
});

describe("scene exits", () => {
  it("never leaves without holdSeconds", () => {
    expect(leaveProgress(1e6, undefined)).toBe(0);
    expect(leaveProgress(2, 2)).toBe(0);
    expect(leaveProgress(2.6, 2, 0.1, 0.4)).toBe(1);
  });
});

describe("placeWords", () => {
  it("places every word, centred or from the left", () => {
    const block = { lines: ["one two", "three"], size: 10 };
    const centred = placeWords(block, 1, width);
    expect(centred).toHaveLength(3);
    expect(centred[0]).toEqual({ x: -17.5, y: -10 });
    expect(centred[1].x).toBeCloseTo(2.5);
    expect(centred[2]).toEqual({ x: -12.5, y: 0 });
    expect(placeWords(block, 1, width, "left").map((word) => word.x)).toEqual([0, 20, 0]);
  });
});

describe("feature-list stack", () => {
  it("always fills the stack, and ends even", () => {
    for (const up of [1, 2, 3, 4]) {
      expect(stackHeights(3, up, 900).reduce((a, b) => a + b, 0)).toBeCloseTo(900);
    }
    const [first, second, third] = stackHeights(3, 2, 900);
    expect(second).toBeGreaterThan(first);
    expect(third).toBe(0);
    expect(stackHeights(3, 4, 900)).toEqual([300, 300, 300]);
  });
});

describe("stat-card levels", () => {
  it("works the previous level back from the change", () => {
    expect(previousValue(112, 12, "%")).toBeCloseTo(100);
    expect(previousValue(92, -8, "%")).toBeCloseTo(100);
    expect(previousValue(40, 5, "pts")).toBe(35);
    expect(previousValue(40, undefined, "%")).toBe(40);
    expect(previousValue(0, -100, "%")).toBe(0);
  });

  it("reads a percentage as a share and a count as the whole", () => {
    expect(fullScale(34, 34, undefined, "%")).toBe(100);
    expect(fullScale(3, 3, undefined, "")).toBe(3);
    expect(fullScale(80, 100, undefined, "k")).toBe(100);
    expect(fullScale(1284, 1146, 1500, "")).toBe(1500);
  });
});
