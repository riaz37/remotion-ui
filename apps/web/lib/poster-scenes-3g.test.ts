import { describe, expect, it } from "vitest";
import { backgroundIsDark, writeHead } from "../registry/bases/default/scenes/code-reveal";
import { stepWindows } from "../registry/bases/default/scenes/code-accordion";
import { diffLines, rowAt } from "../registry/bases/default/scenes/code-diff-wipe";
import { runTimes } from "../registry/bases/default/scenes/terminal-simulator";
import { chatTurns } from "../registry/bases/default/scenes/chat-to-preview";
import { cameraPull } from "../registry/bases/default/scenes/device-mockup-zoom";
import { fitMono, wrapTokens } from "../registry/bases/default/lib/code-syntax";
import { POSTER } from "../registry/bases/default/lib/poster";

describe("code-syntax wrapping", () => {
  it("wraps long lines instead of shrinking below the cap", () => {
    const wide = fitMono({ lengths: [200, 10], width: 600, height: 2000, maxSize: 40, minSize: 10 });
    expect(wide.size).toBe(40);
    expect(wide.cols).toBe(Math.floor(600 / (40 * 0.6)));
  });

  it("keeps colours when it cuts a line", () => {
    const rows = wrapTokens([{ text: "abcdef", kind: "keyword" }, { text: "gh", kind: "plain" }], 4);
    expect(rows.map((r) => r.map((t) => t.text).join(""))).toEqual(["abcd", "efgh"]);
    expect(rows[1][0].kind).toBe("keyword");
  });
});

describe("code-reveal", () => {
  it("writes at the given rate and reports when it is done", () => {
    expect(writeHead(0, 100, 50).chars).toBe(0);
    expect(writeHead(1.35, 100, 50).chars).toBe(50);
    expect(writeHead(9, 100, 50)).toEqual({ chars: 100, doneAt: 2.35 });
  });

  it("picks syntax colours from the page", () => {
    expect(backgroundIsDark(POSTER.ink)).toBe(true);
    expect(backgroundIsDark(POSTER.paper)).toBe(false);
  });
});

describe("code-accordion", () => {
  it("opens steps in turn and keeps the last open", () => {
    const w = stepWindows([{ title: "a", code: "x".repeat(70) }, { title: "b", code: "y" }], 0.5, 70);
    expect(w[0].open).toBeCloseTo(0.45);
    expect(w[1].open).toBeCloseTo(w[0].close);
    expect(w[1].close).toBe(Infinity);
  });

  it("plays only the active step", () => {
    const w = stepWindows([{ title: "a", code: "x" }, { title: "b", code: "y" }], 0.5, 70, 1);
    expect(w[0].open).toBe(Infinity);
    expect(Number.isFinite(w[1].open)).toBe(true);
  });
});

describe("code-diff-wipe", () => {
  it("diffs line by line", () => {
    expect(diffLines(["a", "b", "c"], ["a", "x", "c"]).map((r) => r.kind)).toEqual(["context", "remove", "add", "context"]);
  });

  it("reaches rows in order across the wipe", () => {
    expect(rowAt(0, 4, 2)).toBeCloseTo(0.6);
    expect(rowAt(2, 4, 2)).toBeCloseTo(1.6);
  });
});

describe("terminal-simulator", () => {
  it("runs steps after the command is submitted and lands the summary last", () => {
    const run = runTimes("abc", [{ text: "a" }, { text: "b", work: 1 }]);
    expect(run.steps[0].starts).toBeGreaterThan(run.submit);
    expect(run.steps[1].resolves - run.steps[1].starts).toBeCloseTo(1);
    expect(run.summary).toBeGreaterThan(run.steps[1].resolves);
  });
});

describe("chat-to-preview", () => {
  it("types, sends and streams in order, and builds while the answer streams", () => {
    const { turns, buildFrom, builtAt } = chatTurns([{ role: "user", text: "hello" }, { role: "assistant", text: "one two three four" }]);
    expect(turns[1].landAt).toBeGreaterThan(turns[0].landAt);
    expect(turns[1].doneAt - turns[1].landAt).toBeCloseTo(0.5);
    expect(buildFrom).toBe(turns[1].landAt);
    expect(builtAt).toBeGreaterThan(turns[1].doneAt);
  });
});

describe("device-mockup-zoom camera", () => {
  it("starts on the screen, pulls back and pushes in again", () => {
    expect(cameraPull(0, 0.5)).toBe(0);
    expect(cameraPull(3, 0.5)).toBeCloseTo(1);
    expect(cameraPull(6, 0.5, 4)).toBeCloseTo(0);
  });
});
