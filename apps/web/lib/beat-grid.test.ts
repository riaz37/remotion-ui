import { describe, expect, it } from "vitest";
import { createBeatGrid, trackOffsetFor } from "../registry/bases/default/lib/beat-grid";

describe("createBeatGrid", () => {
  const grid = createBeatGrid({ bpm: 120, fps: 30 });

  it("converts beats and bars to frames", () => {
    expect(grid.framesPerBeat).toBe(15);
    expect(grid.beats(1)).toBe(15);
    expect(grid.beats(0.25)).toBe(4); // a 16th note, rounded
    expect(grid.bars(1)).toBe(60);
    expect(grid.bars(15)).toBe(900);
  });

  it("places 1-indexed bars and 0-indexed beats", () => {
    expect(grid.at(1)).toBe(0);
    expect(grid.at(1, 1)).toBe(15);
    expect(grid.at(9)).toBe(480);
    expect(grid.at(7, 2)).toBe(390);
  });

  it("shifts everything by offsetFrames", () => {
    const late = createBeatGrid({ bpm: 120, fps: 30, offsetFrames: 10 });
    expect(late.at(1)).toBe(10);
    expect(late.at(2)).toBe(70);
    expect(late.beats(1)).toBe(15); // durations ignore the offset
  });

  it("does not drift on tempos that do not divide the frame rate", () => {
    const odd = createBeatGrid({ bpm: 119.85, fps: 30 });
    // Absolute rounding: bar 101 is 400 beats in, not 400 × round(15.02).
    expect(odd.at(101)).toBe(Math.round((400 * 60 * 30) / 119.85));
  });

  it("supports other meters", () => {
    const waltz = createBeatGrid({ bpm: 90, fps: 30, beatsPerBar: 3 });
    expect(waltz.bars(1)).toBe(60);
    expect(waltz.at(2)).toBe(60);
  });

  it("reports the musical position of a frame", () => {
    expect(grid.position(0)).toMatchObject({ bar: 1, beat: 0, beatProgress: 0, totalBeats: 0 });
    const p = grid.position(487.5);
    expect(p.bar).toBe(9);
    expect(p.beat).toBe(0);
    expect(p.beatProgress).toBeCloseTo(0.5);
    expect(p.barProgress).toBeCloseTo(0.125);
    expect(grid.position(-15).bar).toBe(0); // before bar 1 is bar 0, beat 3
    expect(grid.position(-15).beat).toBe(3);
  });

  it("pulses 1 on each beat and decays to 0", () => {
    expect(grid.pulse(0)).toBe(1);
    expect(grid.pulse(15)).toBe(1);
    expect(grid.pulse(5)).toBeGreaterThan(0);
    expect(grid.pulse(5)).toBeLessThan(1);
    expect(grid.pulse(14)).toBeLessThan(grid.pulse(5));
    expect(grid.pulse(10, { decayBeats: 0.5 })).toBe(0);
    expect(grid.pulse(-5)).toBe(0); // nothing before the first beat
  });

  it("maps a cue list to frames", () => {
    expect(grid.frames([[1], [2, 1], [9, 0.5]])).toEqual([0, 75, 488]);
  });

  it("rejects bad input", () => {
    expect(() => createBeatGrid({ bpm: 0, fps: 30 })).toThrow(/bpm/);
    expect(() => createBeatGrid({ bpm: 120, fps: Number.NaN })).toThrow(/fps/);
    expect(() => createBeatGrid({ bpm: 120, fps: 30, beatsPerBar: 2.5 })).toThrow(/beatsPerBar/);
    expect(() => grid.at(0)).toThrow(/bar/);
  });
});

describe("trackOffsetFor", () => {
  it("returns the seconds to trim so a track's drop lands on a bar", () => {
    const grid = createBeatGrid({ bpm: 120, fps: 30 });
    expect(trackOffsetFor(grid, { dropSeconds: 34.2, bar: 9 })).toBeCloseTo(18.2);
  });

  it("refuses a drop that comes before the bar", () => {
    const grid = createBeatGrid({ bpm: 120, fps: 30 });
    expect(() => trackOffsetFor(grid, { dropSeconds: 10, bar: 9 })).toThrow(/before/);
  });
});
