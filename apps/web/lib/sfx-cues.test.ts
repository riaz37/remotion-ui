import { describe, expect, it } from "vitest";
import { resolveSfxCues } from "../registry/bases/default/primitives/sfx-cues";

describe("resolveSfxCues", () => {
  it("sorts cues by frame and multiplies the master volume in", () => {
    const out = resolveSfxCues(
      [
        { src: "b.wav", at: 30, volume: 0.5 },
        { src: "a.wav", at: 0 },
      ],
      0.8,
    );
    expect(out.map((c) => c.src)).toEqual(["a.wav", "b.wav"]);
    expect(out[0].volume).toBeCloseTo(0.8);
    expect(out[1].volume).toBeCloseTo(0.4);
  });

  it("rounds fractional frames and does not mutate the input", () => {
    const cues = [{ src: "a.wav", at: 7.5 }];
    expect(resolveSfxCues(cues, 1)[0].at).toBe(8);
    expect(cues[0].at).toBe(7.5);
  });

  it("gives every cue a stable, unique key", () => {
    const out = resolveSfxCues(
      [
        { src: "a.wav", at: 0 },
        { src: "a.wav", at: 0 },
      ],
      1,
    );
    expect(new Set(out.map((c) => c.key)).size).toBe(2);
  });

  it("rejects bad cues with a message naming the cue", () => {
    expect(() => resolveSfxCues([{ src: "", at: 0 }], 1)).toThrow(/src/);
    expect(() => resolveSfxCues([{ src: "a.wav", at: -1 }], 1)).toThrow(/cue 0/);
    expect(() => resolveSfxCues([{ src: "a.wav", at: 0, volume: -1 }], 1)).toThrow(/volume/);
    expect(() => resolveSfxCues([{ src: "a.wav", at: 0, durationInFrames: 0 }], 1)).toThrow(
      /durationInFrames/,
    );
  });
});
