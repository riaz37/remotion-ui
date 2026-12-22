import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Static guard for the poster scenes (every scene that draws through
 * `lib/poster`). Their type is sized from the short edge, so the floor can be
 * read straight from the source: a `fontSize`, `maxSize` or `Math.max` floor
 * written as `short * x` must keep x at or above 0.04 (the brief asks for about
 * 0.045; a little headroom is left for floors that a fitter lifts). Mono code
 * is exempt: it wraps through `fitMono` with its own minimum.
 *
 * It also keeps the rejected look out: no navy plates, no radial glows and no
 * uppercase tracked kickers.
 */
const SCENES = path.join(__dirname, "../registry/bases/default/scenes");
const FLOOR = 0.04;

const posterScenes = readdirSync(SCENES, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => ({ name: entry.name, source: readFileSync(path.join(SCENES, entry.name, "index.tsx"), "utf8") }))
  .filter(({ source }) => source.includes("@/remotion/lib/poster"));

describe("poster scene legibility", () => {
  it("finds the poster scenes", () => {
    expect(posterScenes.length).toBeGreaterThan(50);
  });

  it(`keeps type floors at or above ${FLOOR} of the short edge`, () => {
    const pattern = /(fontSize|maxSize|Math\.max)\s*[:(]\s*short \* (0\.\d+)/g;
    const under = posterScenes.flatMap(({ name, source }) =>
      [...source.matchAll(pattern)]
        .filter((match) => Number(match[2]) < FLOOR)
        .map((match) => `${name}: ${match[0]}`),
    );
    expect(under).toEqual([]);
  });

  it("keeps the rejected look out", () => {
    const banned = /#080810|#0c0c14|radial-gradient|textTransform:\s*"uppercase"/;
    expect(posterScenes.filter(({ source }) => banned.test(source)).map(({ name }) => name)).toEqual([]);
  });
});
