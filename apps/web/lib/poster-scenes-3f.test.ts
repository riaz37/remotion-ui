import { describe, expect, it } from "vitest";
import { dragProgress, uploadLevel } from "../registry/bases/default/scenes/drag-drop-flow";
import { fieldTimes } from "../registry/bases/default/scenes/form-fill-sequence";
import { tabState } from "../registry/bases/default/scenes/tab-switch-panel";
import { rankOf, searchBeats } from "../registry/bases/default/scenes/search-results-populate";
import { flattenTree } from "../registry/bases/default/scenes/file-tree-reveal";
import { edgesOf } from "../registry/bases/default/scenes/commit-graph";

describe("drag-drop-flow", () => {
  it("drags before it uploads and fills the zone to the top", () => {
    expect(dragProgress(0)).toBe(0);
    expect(uploadLevel(1.5)).toBe(0);
    expect(dragProgress(3)).toBe(1);
    expect(uploadLevel(9)).toBe(1);
  });
});

describe("form-fill-sequence timing", () => {
  it("gives a longer value more time and starts each field after the last", () => {
    const [a, b] = fieldTimes([{ label: "a", value: "abcd" }, { label: "b", value: "abcdefgh" }], 4);
    expect(a.to - a.from).toBeCloseTo(1);
    expect(b.to - b.from).toBeCloseTo(2);
    expect(b.from).toBeGreaterThan(a.to);
  });
});

describe("tab-switch-panel", () => {
  it("holds on the first tab, visits each tab once and holds on the last", () => {
    expect(tabState(0, 4, 0, 1, 1, 0.5)).toEqual({ from: 0, to: 0, progress: 1 });
    const mid = tabState(1.25, 4, 0, 1, 1, 0.5);
    expect([mid.from, mid.to]).toEqual([0, 1]);
    expect(mid.progress).toBeGreaterThan(0);
    expect(tabState(20, 4, 0, 1, 1, 0.5)).toEqual({ from: 2, to: 3, progress: 1 });
  });

  it("goes back one tab when it starts on the last", () => {
    expect(tabState(20, 3, 2, 1, 1, 0.5)).toMatchObject({ from: 2, to: 1 });
  });
});

describe("search-results-populate", () => {
  it("ranks by score and keeps arrival order on ties", () => {
    expect(rankOf([{ title: "a", score: 0.2 }, { title: "b", score: 0.9 }, { title: "c", score: 0.9 }])).toEqual([2, 0, 1]);
  });

  it("types, searches, streams and re-ranks in order", () => {
    const beats = searchBeats(10, 10, 0.5, 3);
    expect(beats.rows).toBeCloseTo(beats.typed + 0.5);
    expect(beats.rerank).toBeGreaterThan(beats.rows);
    expect(beats.tag).toBeGreaterThan(beats.rerank);
  });
});

describe("file-tree-reveal", () => {
  it("flattens in reading order with parents and last descendants", () => {
    const rows = flattenTree([{ name: "src", children: [{ name: "a.ts" }, { name: "lib", children: [{ name: "b.ts" }] }] }, { name: "c.json" }]);
    expect(rows.map((r) => r.path)).toEqual(["src", "src/a.ts", "src/lib", "src/lib/b.ts", "c.json"]);
    expect(rows[0]).toMatchObject({ isFolder: true, lastChild: 3, depth: 0 });
    expect(rows[3]).toMatchObject({ parent: 2, depth: 2 });
    expect(rows[4].isFolder).toBe(false);
  });
});

describe("commit-graph edges", () => {
  it("links each commit to its parent and a merge to its second parent", () => {
    expect(edgesOf([{ message: "a", hash: "1" }, { message: "b", hash: "2" }, { message: "m", hash: "3", parent: 0, mergeFrom: 1 }])).toEqual([
      { from: 0, to: 1, merge: false },
      { from: 0, to: 2, merge: false },
      { from: 1, to: 2, merge: true },
    ]);
  });
});
