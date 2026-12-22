import { describe, expect, it } from "vitest";
import { frameSize, leafOpen } from "../registry/bases/default/scenes/media-frame";
import { slabColor, wipeState } from "../registry/bases/default/scenes/media-sequence";
import { dividerState } from "../registry/bases/default/scenes/split-screen";
import { printsOnPile, throwOf } from "../registry/bases/default/scenes/b-roll-stack";
import { marksBox } from "../registry/bases/default/scenes/zoom-pan-frame";
import { mapTarget, tagSide } from "../registry/bases/default/scenes/callout-spotlight";
import { POSTER } from "../registry/bases/default/lib/poster";

describe("media-frame leaves", () => {
  it("open after openAt, hold without holdSeconds and close with it", () => {
    expect(leafOpen(0, 0.35)).toBe(0);
    expect(leafOpen(2, 0.35)).toBeCloseTo(1);
    expect(leafOpen(20, 0.35)).toBeCloseTo(1);
    expect(leafOpen(5, 0.35, 3)).toBeCloseTo(0);
  });

  it("cuts the frame to the aspect inside the box", () => {
    expect(frameSize(1600, 600, 16 / 9)).toEqual({ w: 600 * (16 / 9), h: 600 });
    expect(frameSize(900, 1200, 16 / 9).w).toBe(900);
    expect(frameSize(900, -10, 1).w).toBe(0);
  });
});

describe("media-sequence slabs", () => {
  it("finds the shot on screen and how far its slab has got", () => {
    const starts = [0, 3, 6];
    expect(wipeState(0, starts, 0.7)).toEqual({ index: 0, progress: 0 });
    expect(wipeState(1, starts, 0.7)).toEqual({ index: 0, progress: 1 });
    expect(wipeState(3, starts, 0.7).index).toBe(1);
    expect(wipeState(3, starts, 0.7).progress).toBeCloseTo(0.5, 1);
    expect(wipeState(9, starts, 0.7)).toEqual({ index: 2, progress: 1 });
  });

  it("cycles colours and lets an item pick its own", () => {
    const items = [{ src: "a" }, { src: "b", backgroundColor: "#123456" }, { src: "c" }, { src: "d" }];
    expect(slabColor(items, 0, [])).toBe(POSTER.red);
    expect(slabColor(items, 1, [])).toBe("#123456");
    expect(slabColor(items, 3, ["#000", "#fff"])).toBe("#fff");
  });
});

describe("split-screen divider", () => {
  it("rests at the split, wipes to the edge and closes the panels on exit", () => {
    expect(dividerState(2, 0.5).at).toBe(0.5);
    expect(dividerState(2, 0.5).open).toBeCloseTo(1);
    expect(dividerState(5, 0.5, 1.6).at).toBeCloseTo(0);
    expect(dividerState(6, 0.5, undefined, 3).open).toBeCloseTo(0);
    expect(dividerState(0, 0.5).open).toBe(0);
  });
});

describe("b-roll-stack pile", () => {
  it("keeps the top print and three under it", () => {
    expect(printsOnPile(0, 0.25, 1)).toEqual([]);
    expect(printsOnPile(0.3, 0.25, 1)).toEqual([0]);
    expect(printsOnPile(2.3, 0.25, 1)).toEqual([0, 1, 2]);
    expect(printsOnPile(9.3, 0.25, 1)).toEqual([6, 7, 8, 9]);
  });

  it("throws alternate prints from opposite sides with opposite tilts", () => {
    expect(Math.sign(throwOf(0).rotate)).toBe(-Math.sign(throwOf(1).rotate));
    expect(Math.abs(throwOf(4).fromRotate)).toBeGreaterThan(Math.abs(throwOf(4).rotate));
  });
});

describe("zoom-pan-frame marks", () => {
  it("start at the frame inset and close on the focus inside the frame", () => {
    expect(marksBox(0, 1920, 1080, { x: 0.5, y: 0.5 }, 60)).toEqual({ x: 60, y: 60, w: 1800, h: 960 });
    const box = marksBox(1, 1920, 1080, { x: 1, y: 0 }, 60);
    expect(box.x + box.w).toBeCloseTo(1860);
    expect(box.y).toBeCloseTo(60);
  });
});

describe("callout-spotlight placement", () => {
  it("maps the target through a cover fit", () => {
    const rect = mapTarget({ x: 640, y: 360, width: 100, height: 100 }, 1920, 1080, 1280, 720);
    expect(rect.x).toBeCloseTo(960);
    expect(rect.width).toBeCloseTo(150);
  });

  it("puts the tag on the side with the most room", () => {
    expect(tagSide({ x: 100, y: 400, width: 300, height: 200 }, 1920, 1080, 600, 300)).toBe("right");
    expect(tagSide({ x: 1500, y: 400, width: 300, height: 200 }, 1920, 1080, 600, 300)).toBe("left");
    expect(tagSide({ x: 100, y: 100, width: 880, height: 300 }, 1080, 1920, 600, 300)).toBe("below");
  });
});
