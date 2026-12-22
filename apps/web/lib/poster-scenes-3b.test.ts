import { describe, expect, it } from "vitest";
import { lineFills } from "../registry/bases/default/scenes/roadmap-lanes";
import { turnsAt } from "../registry/bases/default/scenes/faq-accordion";
import { flapAt, flapSequence } from "../registry/bases/default/scenes/logo-wall";
import { formatClock, scoreAt } from "../registry/bases/default/scenes/sports-scorebug";
import { cardAngle, initialsOf } from "../registry/bases/default/scenes/team-grid";
import { temperatureColor } from "../registry/bases/default/scenes/weather-card";
import { POSTER } from "../registry/bases/default/lib/poster";

describe("logo-wall flaps", () => {
  it("starts blank, ends on the letter, and is the same every render", () => {
    const sequence = flapSequence("N", "a");
    expect(sequence[0]).toBe(" ");
    expect(sequence.at(-1)).toBe("N");
    expect(flapSequence("N", "a")).toEqual(sequence);
    expect(flapSequence(" ", "a")).toEqual([" "]);
  });

  it("rests before and after, and is mid-fall in between", () => {
    const sequence = [" ", "Q", "N"];
    expect(flapAt(sequence, 1, 0)).toEqual({ current: " ", next: " ", fall: 0 });
    expect(flapAt(sequence, 1, 100)).toEqual({ current: "N", next: "N", fall: 0 });
    const mid = flapAt(sequence, 0, 0.075 * 1.5);
    expect(mid.current).toBe("Q");
    expect(mid.next).toBe("N");
    expect(mid.fall).toBeCloseTo(0.5);
  });
});

describe("team-grid cards", () => {
  it("turns edge-on, to initials, to name, and away", () => {
    expect(cardAngle(0, 0, 0)).toBe(-90);
    expect(cardAngle(1, 0, 0)).toBe(0);
    expect(cardAngle(1, 1, 0)).toBe(180);
    expect(cardAngle(1, 1, 1)).toBe(270);
  });

  it("takes first and last initials", () => {
    expect(initialsOf("Ada Okonjo")).toBe("AO");
    expect(initialsOf("Mina Patel-Oyelaran Jones")).toBe("MJ");
    expect(initialsOf("Bo")).toBe("BO");
  });
});

describe("roadmap-lanes fill", () => {
  it("fills lines in reading order", () => {
    expect(lineFills([2, 2], 0.25)).toEqual([0.5, 0]);
    expect(lineFills([2, 2], 0.75)).toEqual([1, 0.5]);
    expect(lineFills([2, 2], 2)).toEqual([1, 1]);
    expect(lineFills([2, 2], -1)).toEqual([0, 0]);
  });
});

describe("faq-accordion pages", () => {
  it("turns the cover at the start, and each question one interval later", () => {
    expect(turnsAt(0, true, 0.8, 2)).toBe(0.8);
    expect(turnsAt(1, true, 0.8, 2)).toBe(2.8);
    expect(turnsAt(0, false, 0.8, 2)).toBe(2.8);
  });
});

describe("weather-card colour", () => {
  it("runs from ice to red, and holds past the ends", () => {
    expect(temperatureColor(9)).toBe(temperatureColor(9.0));
    expect(temperatureColor(-30)).toBe(temperatureColor(-5));
    expect(temperatureColor(45)).toBe(POSTER.red);
    expect(temperatureColor(19)).not.toBe(temperatureColor(9));
  });
});

describe("sports-scorebug", () => {
  it("formats the clock and never goes negative", () => {
    expect(formatClock(154)).toBe("2:34");
    expect(formatClock(0.2)).toBe("0:01");
    expect(formatClock(-4)).toBe("0:00");
  });

  it("moves a score only once the flood covers the bug", () => {
    const changes = [{ side: "home" as const, atSeconds: 1, points: 3 }];
    expect(scoreAt(10, "home", changes, 1.1)).toBe(10);
    expect(scoreAt(10, "home", changes, 1.3)).toBe(13);
    expect(scoreAt(10, "away", changes, 9)).toBe(10);
  });
});
