import { describe, expect, it } from "vitest";
import { lineShares } from "../registry/bases/default/scenes/caption-bumper";
import { punchedPath } from "../registry/bases/default/scenes/comparison-table";
import { clockAt } from "../registry/bases/default/scenes/countdown-timer";
import { pollShares } from "../registry/bases/default/scenes/poll-overlay";
import { trackShares } from "../registry/bases/default/scenes/quiz-question";
import { wheelPosition } from "../registry/bases/default/scenes/timeline-steps";

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

describe("countdown-timer clock", () => {
  it("shows what a clock would, and has the next number in place on the second", () => {
    expect(clockAt(5)).toEqual({ shown: 5, turn: 0 });
    expect(clockAt(4.2).shown).toBe(5);
    expect(clockAt(4.0001).turn).toBeCloseTo(1, 3);
    expect(clockAt(4)).toEqual({ shown: 4, turn: 0 });
  });

  it("stops at zero", () => {
    expect(clockAt(0)).toEqual({ shown: 0, turn: 0 });
    expect(clockAt(-3)).toEqual({ shown: 0, turn: 0 });
  });
});

describe("caption-bumper lines", () => {
  it("always fills the height, and settles to the natural sizes", () => {
    for (const arrivals of [[1, 0, 0, 0], [1, 0.4, 0, 0], [1, 1, 1, 0.5], [1, 1, 1, 1]]) {
      expect(sum(lineShares(arrivals, [100, 200, 100]))).toBeCloseTo(1);
    }
    expect(lineShares([1, 0, 0, 0], [100, 200, 100])).toEqual([1, 0, 0]);
    expect(lineShares([1, 1, 1, 1], [100, 200, 100])).toEqual([0.25, 0.5, 0.25]);
  });

  it("is safe on the first frame", () => {
    expect(lineShares([0, 0], [100])).toEqual([0]);
  });
});

describe("poll-overlay shares", () => {
  it("goes from even to the real result, adding up all the way", () => {
    expect(pollShares([3, 1], [0, 0])).toEqual([0.5, 0.5]);
    expect(pollShares([3, 1], [1, 1])).toEqual([0.75, 0.25]);
    expect(sum(pollShares([412, 268, 143], [1, 0.3, 0]))).toBeCloseTo(1);
  });

  it("stays even without votes", () => {
    expect(pollShares([0, 0], [1, 1])).toEqual([0.5, 0.5]);
  });
});

describe("quiz-question tracks", () => {
  it("leans to the pick, then gives the answer everything", () => {
    const picked = trackShares(2, 1, 1, 0, 0);
    expect(picked[1]).toBeGreaterThan(picked[0]);
    expect(sum(picked)).toBeCloseTo(1);
    expect(trackShares(2, 1, 1, 0, 1)).toEqual([1, 0]);
    expect(trackShares(3, -1, 0, -1, 0)).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });
});

describe("timeline-steps wheel", () => {
  it("rests on every step and stops at the last", () => {
    expect(wheelPosition(0, 3)).toBe(0);
    expect(wheelPosition(0.5 + 1.2, 3)).toBeCloseTo(1);
    expect(wheelPosition(100, 3)).toBe(2);
    expect(wheelPosition(100, 1)).toBe(0);
  });
});

describe("comparison-table punch", () => {
  it("cuts one circle per hole and skips the ones not punched yet", () => {
    const path = punchedPath(100, 200, [{ x: 50, y: 50, r: 10 }, { x: 50, y: 100, r: 0 }]);
    expect(path.startsWith("M0 0H100V200H0Z")).toBe(true);
    expect(path.match(/M/g)).toHaveLength(2);
  });
});
