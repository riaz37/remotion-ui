import { describe, expect, it } from "vitest";
import { crawlOffset } from "../registry/bases/default/scenes/news-ticker-bar";
import { reactionShape, reactionsInFlight } from "../registry/bases/default/scenes/reaction-burst";
import { layoutTree } from "../registry/bases/default/scenes/org-chart-build";
import { eventTimes, sweepDay } from "../registry/bases/default/scenes/calendar-month-fill";
import { boardColors, columnOrder, moveProgress } from "../registry/bases/default/scenes/kanban-move";
import { toastTimes, toneColor } from "../registry/bases/default/scenes/notification-stack";
import { balanceLines, POSTER } from "../registry/bases/default/lib/poster";

describe("news-ticker-bar crawl", () => {
  it("wraps every run width and never moves right", () => {
    expect(crawlOffset(0, 500)).toBe(-0);
    expect(crawlOffset(120, 500)).toBe(-120);
    expect(crawlOffset(620, 500)).toBe(-120);
    expect(crawlOffset(-40, 500)).toBe(-0);
    expect(crawlOffset(100, 0)).toBe(0);
  });
});

describe("reaction-burst stream", () => {
  it("keeps only the reactions still on their arc", () => {
    expect(reactionsInFlight(0, 4, 1)).toEqual([0]);
    expect(reactionsInFlight(1.1, 4, 1)).toEqual([1, 2, 3, 4]);
    expect(reactionsInFlight(-1, 4, 1)).toEqual([]);
    expect(reactionsInFlight(1, 0, 1)).toEqual([]);
  });

  it("closes the tap at stopAfterSeconds and lets the rest finish", () => {
    expect(reactionsInFlight(1.1, 4, 1, 0.5)).toEqual([1, 2]);
    expect(reactionsInFlight(3, 4, 1, 0.5)).toEqual([]);
  });

  it("launches stretched, lands round and shrinks to a point", () => {
    expect(reactionShape(0, 2.6).scale).toBe(0);
    const landed = reactionShape(1, 2.6);
    expect(landed.scale).toBeCloseTo(1);
    expect(landed.stretch).toBeCloseTo(1, 1);
    expect(reactionShape(0.1, 2.6).stretch).toBeGreaterThan(1);
    expect(reactionShape(2.6, 2.6).scale).toBeCloseTo(0);
  });
});

describe("org-chart-build layout", () => {
  it("makes each parent exactly as wide as its children", () => {
    const { slots, leaves, depth } = layoutTree([
      { name: "A" },
      { name: "B", parent: 0 },
      { name: "C", parent: 0 },
      { name: "D", parent: 1 },
      { name: "E", parent: 1 },
    ]);
    expect(leaves).toBe(3);
    expect(depth).toBe(3);
    expect(slots[0]).toMatchObject({ depth: 0, start: 0, span: 3 });
    expect(slots[1]).toMatchObject({ depth: 1, start: 0, span: 2, order: 0 });
    expect(slots[2]).toMatchObject({ depth: 1, start: 2, span: 1, order: 1 });
    expect(slots[4]).toMatchObject({ depth: 2, start: 1, span: 1, order: 1 });
  });

  it("treats a missing or later parent as a root", () => {
    const { slots, leaves } = layoutTree([{ name: "A", parent: 1 }, { name: "B", parent: 7 }]);
    expect(slots.map((slot) => slot.depth)).toEqual([0, 0]);
    expect(leaves).toBe(2);
    expect(layoutTree([])).toEqual({ slots: [], leaves: 0, depth: 0 });
  });
});

describe("calendar-month-fill sweep", () => {
  const events = [
    { day: 12, label: "Beta" },
    { day: 4, label: "Kickoff" },
    { day: 4, label: "Same day" },
  ];
  const timed = eventTimes(events, 1, 0.5);

  it("orders events by day, then by input order", () => {
    expect(timed.map(({ index }) => index)).toEqual([1, 2, 0]);
    expect(timed.map(({ at }) => at)).toEqual([1, 1.5, 2]);
  });

  it("reaches each event on its second and runs out to the month's end", () => {
    expect(sweepDay(0, 0.5, 31, timed)).toBe(1);
    expect(sweepDay(1, 0.5, 31, timed)).toBeCloseTo(5);
    expect(sweepDay(2, 0.5, 31, timed)).toBeCloseTo(13);
    expect(sweepDay(10, 0.5, 31, timed)).toBe(32);
  });

  it("runs straight through the month with no events", () => {
    expect(sweepDay(0.2, 0.5, 30, [])).toBe(1);
    expect(sweepDay(0.85, 0.5, 30, [])).toBeCloseTo(16);
    expect(sweepDay(1.2, 0.5, 30, [])).toBe(31);
  });
});

describe("kanban-move board", () => {
  const cards = [
    { title: "a", column: 0 },
    { title: "b", column: 0, moveTo: 1, moveAtSeconds: 2 },
    { title: "c", column: 1 },
    { title: "d", column: 0, moveTo: 1, moveAtSeconds: 1 },
  ];

  it("stacks starters first, then arrivals in arrival order", () => {
    expect(columnOrder(cards, 2)).toEqual([[0, 1, 3], [2, 3, 1]]);
  });

  it("moves only cards that have somewhere to go", () => {
    expect(moveProgress(cards[0], 5, 0.6)).toBe(0);
    expect(moveProgress({ title: "x", column: 1, moveTo: 1, moveAtSeconds: 0 }, 5, 0.6)).toBe(0);
    expect(moveProgress(cards[1], 1.9, 0.6)).toBe(0);
    expect(moveProgress(cards[1], 2.3, 0.6)).toBeGreaterThan(0);
    expect(moveProgress(cards[1], 3, 0.6)).toBe(1);
  });

  it("gives the last column the accent and the middle ones gold, red, teal", () => {
    expect(boardColors(POSTER.paper, 1, "#123456")).toEqual(["#123456"]);
    const colors = boardColors(POSTER.paper, 4, "#123456");
    expect(colors.slice(1)).toEqual([POSTER.gold, POSTER.red, "#123456"]);
    expect(colors[0]).not.toBe(POSTER.paper);
  });
});

describe("notification-stack toasts", () => {
  it("falls back to the stagger and honours per-toast timing", () => {
    const times = toastTimes([{ title: "a" }, { title: "b", atSeconds: 5, holdFor: 1 }, { title: "c" }], 0.3, 0.6, 2);
    expect(times[0].at).toBeCloseTo(0.3);
    expect(times[1].at).toBe(5);
    expect(times[1].leaveAt - times[1].at).toBeCloseTo(times[0].leaveAt - times[0].at - 1);
    expect(times[2].at).toBeCloseTo(1.5);
  });

  it("colours each tone, with warn taking the accent", () => {
    expect(toneColor("success", "#abcdef")).toBe(POSTER.teal);
    expect(toneColor("error", "#abcdef")).toBe(POSTER.red);
    expect(toneColor("warn", "#abcdef")).toBe("#abcdef");
    expect(toneColor("info", "#abcdef")).toBe(POSTER.paper);
  });
});

describe("poster line breaks", () => {
  const width = (text: string) => text.length;

  it("breaks a long hyphenated word after a hyphen, without adding a space", () => {
    const lines = balanceLines("keynote-final-approved-by-legal.mp4", 3, width);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe("keynote-final-approved-by-legal.mp4");
  });

  it("leaves short hyphenated words whole", () => {
    expect(balanceLines("a right-to x", 3, width).some((line) => line.includes("right-to"))).toBe(true);
  });
});
