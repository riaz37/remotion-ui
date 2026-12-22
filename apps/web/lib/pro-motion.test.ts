import { describe, expect, it } from "vitest";
import { transitionPhase } from "../registry/bases/default/lib/transition-timing";
import { zoomThroughPhase } from "../registry/bases/default/primitives/zoom-through";
import { isMoving, sampleFrames } from "../registry/bases/default/primitives/motion-blur";
import {
  EASING_CUT_IN,
  EASING_CUT_OUT,
  EASING_SETTLE,
  drift,
  framesAtFps,
  throughCut,
} from "../registry/bases/default/lib/timing";

const speed = (fn: (f: number) => number, f: number, h = 0.01) => (fn(f + h) - fn(f - h)) / (2 * h);

describe("framesAtFps", () => {
  it("leaves 30 fps projects exactly as they were", () => {
    for (const frames of [0, 1, 2.5, 16, 22]) expect(framesAtFps(frames, 30)).toBe(frames);
  });

  it("keeps the same wall-clock length at other rates", () => {
    expect(framesAtFps(22, 60)).toBe(44);
    expect(framesAtFps(30, 24)).toBe(24);
    expect(framesAtFps(2.5, 60)).toBe(5);
  });
});

describe("cut curves", () => {
  it("never overshoot", () => {
    for (const ease of [EASING_CUT_IN, EASING_CUT_OUT, EASING_SETTLE]) {
      let last = 0;
      for (let t = 0; t <= 1; t += 0.01) {
        const value = ease(t);
        expect(value).toBeGreaterThanOrEqual(last - 1e-6);
        expect(value).toBeLessThanOrEqual(1 + 1e-6);
        last = value;
      }
    }
  });

  it("leaves fast and arrives fast", () => {
    expect(EASING_CUT_OUT(0.5)).toBeLessThan(0.3);
    expect(EASING_CUT_IN(0.5)).toBeGreaterThan(0.7);
  });
});

describe("throughCut", () => {
  const move = (f: number) => throughCut(f, { from: 10, cut: 24, to: 46 });

  it("runs 0 to 1 and clamps outside the move", () => {
    expect(move(0)).toBe(0);
    expect(move(10)).toBe(0);
    expect(move(46)).toBeCloseTo(1);
    expect(move(90)).toBeCloseTo(1);
  });

  it("carries its speed across the cut", () => {
    const before = speed(move, 23.95);
    const after = speed(move, 24.05);
    expect(before).toBeGreaterThan(0);
    expect(Math.abs(after - before) / before).toBeLessThan(0.12);
  });

  it("is fastest at the cut", () => {
    expect(speed(move, 24.05)).toBeGreaterThan(speed(move, 14));
    expect(speed(move, 24.05)).toBeGreaterThan(speed(move, 38));
  });

  it("rejects windows that are out of order", () => {
    expect(() => throughCut(0, { from: 10, cut: 10, to: 20 })).toThrow(/from < cut < to/);
  });
});

describe("drift", () => {
  it("creeps at the same rate whatever the frame rate", () => {
    expect(drift(0, 30)).toBe(1);
    expect(drift(30, 30)).toBeCloseTo(drift(60, 60));
    expect(drift(30, 30)).toBeGreaterThan(1);
  });
});

describe("motion blur sampling", () => {
  it("is on everywhere without windows, and only inside them with", () => {
    expect(isMoving(5, undefined)).toBe(true);
    expect(isMoving(5, [[10, 20]])).toBe(false);
    expect(isMoving(10, [[10, 20]])).toBe(true);
    expect(isMoving(20, [[10, 20]])).toBe(true);
    expect(isMoving(5, [])).toBe(false);
  });

  it("ends on the current frame and spans the shutter", () => {
    const frames = sampleFrames(10, 16, 0.8);
    expect(frames).toHaveLength(16);
    expect(frames[15]).toBe(10);
    expect(frames[0]).toBeCloseTo(10 - (0.8 * 15) / 16);
  });

  it("never samples before frame 0", () => {
    expect(Math.min(...sampleFrames(0, 8, 1))).toBe(0);
  });

  it("only accepts powers of two, which is what keeps the average unbiased", () => {
    expect(() => sampleFrames(10, 12, 0.8)).toThrow(/power of two/);
  });
});

describe("crossfades", () => {
  it("always keep one scene opaque, so the background never shows", () => {
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const progress = Math.min(1, p);
      const incoming = transitionPhase(progress, "entering", { fade: true }).opacity;
      const outgoing = transitionPhase(progress, "exiting", { fade: true }).opacity;
      expect(Math.max(incoming, outgoing)).toBe(1);
    }
  });
});

describe("zoomThroughPhase", () => {
  it("shows exactly one scene at every moment", () => {
    for (let i = 0; i <= 100; i += 1) {
      const p = i / 100;
      expect(zoomThroughPhase(p, true).visible).toBe(!zoomThroughPhase(p, false).visible);
    }
  });

  it("is exactly at rest at both ends, and meets at the cut", () => {
    expect(zoomThroughPhase(0, false).displace).toBe(0);
    expect(zoomThroughPhase(1, true).displace).toBe(0);
    expect(zoomThroughPhase(0.5, true).displace).toBe(1);
    expect(zoomThroughPhase(0.4999, false).displace).toBeCloseTo(1, 2);
  });
});
