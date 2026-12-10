# Remotion official docs mirror

Last updated: **2026-12-09**

Fetched from [remotion-dev/remotion](https://github.com/remotion-dev/remotion) `packages/docs/docs/*.mdx` — the same source that powers [remotion.dev/docs](https://www.remotion.dev/docs).

Refresh: `pnpm docs:remotion`

| Topic | Local file | Live docs |
|-------|------------|-----------|
| sequence | [sequence.md](./sequence.md) | [https://www.remotion.dev/docs/sequence](https://www.remotion.dev/docs/sequence) |
| absolute-fill | [absolute-fill.md](./absolute-fill.md) | [https://www.remotion.dev/docs/absolute-fill](https://www.remotion.dev/docs/absolute-fill) |
| animating-properties | [animating-properties.md](./animating-properties.md) | [https://www.remotion.dev/docs/animating-properties](https://www.remotion.dev/docs/animating-properties) |
| interpolate | [interpolate.md](./interpolate.md) | [https://www.remotion.dev/docs/interpolate](https://www.remotion.dev/docs/interpolate) |
| use-current-frame | [use-current-frame.md](./use-current-frame.md) | [https://www.remotion.dev/docs/use-current-frame](https://www.remotion.dev/docs/use-current-frame) |
| spring | [spring.md](./spring.md) | [https://www.remotion.dev/docs/spring](https://www.remotion.dev/docs/spring) |
| easing | [easing.md](./easing.md) | [https://www.remotion.dev/docs/easing](https://www.remotion.dev/docs/easing) |
| series | [series.md](./series.md) | [https://www.remotion.dev/docs/series](https://www.remotion.dev/docs/series) |
| player | [player.md](./player.md) | [https://www.remotion.dev/docs/player](https://www.remotion.dev/docs/player) |
| transitions/transitionseries | [transitions-transitionseries.md](./transitions-transitionseries.md) | [https://www.remotion.dev/docs/transitions/transitionseries](https://www.remotion.dev/docs/transitions/transitionseries) |
| transitions | [transitions.md](./transitions.md) | [https://www.remotion.dev/docs/transitions](https://www.remotion.dev/docs/transitions) |
| captions | [captions.md](./captions.md) | [https://www.remotion.dev/docs/captions](https://www.remotion.dev/docs/captions) |
| layout-utils | [layout-utils.md](./layout-utils.md) | [https://www.remotion.dev/docs/layout-utils](https://www.remotion.dev/docs/layout-utils) |
| media-utils | [media-utils.md](./media-utils.md) | [https://www.remotion.dev/docs/media-utils](https://www.remotion.dev/docs/media-utils) |
| paths | [paths.md](./paths.md) | [https://www.remotion.dev/docs/paths](https://www.remotion.dev/docs/paths) |
| paths/interpolate-paths | [paths-interpolate-paths.md](./paths-interpolate-paths.md) | [https://www.remotion.dev/docs/paths/interpolate-paths](https://www.remotion.dev/docs/paths/interpolate-paths) |
| loop | [loop.md](./loop.md) | [https://www.remotion.dev/docs/loop](https://www.remotion.dev/docs/loop) |
| player/premounting | [player-premounting.md](./player-premounting.md) | [https://www.remotion.dev/docs/player/premounting](https://www.remotion.dev/docs/player/premounting) |
| motion-blur | [motion-blur.md](./motion-blur.md) | [https://www.remotion.dev/docs/motion-blur](https://www.remotion.dev/docs/motion-blur) |
| motion-blur/common-mistake | [motion-blur-common-mistake.md](./motion-blur-common-mistake.md) | [https://www.remotion.dev/docs/motion-blur/common-mistake](https://www.remotion.dev/docs/motion-blur/common-mistake) |
| motion-blur/html-in-canvas-motion-blur | [motion-blur-html-in-canvas-motion-blur.md](./motion-blur-html-in-canvas-motion-blur.md) | [https://www.remotion.dev/docs/motion-blur/html-in-canvas-motion-blur](https://www.remotion.dev/docs/motion-blur/html-in-canvas-motion-blur) |
| effects | [effects.md](./effects.md) | [https://www.remotion.dev/docs/effects](https://www.remotion.dev/docs/effects) |
| html-in-canvas-guide | [html-in-canvas-guide.md](./html-in-canvas-guide.md) | [https://www.remotion.dev/docs/html-in-canvas-guide](https://www.remotion.dev/docs/html-in-canvas-guide) |
| html-in-canvas-bugs | [html-in-canvas-bugs.md](./html-in-canvas-bugs.md) | [https://www.remotion.dev/docs/html-in-canvas-bugs](https://www.remotion.dev/docs/html-in-canvas-bugs) |
| options/allow-html-in-canvas | [options-allow-html-in-canvas.md](./options-allow-html-in-canvas.md) | [https://www.remotion.dev/docs/options/allow-html-in-canvas](https://www.remotion.dev/docs/options/allow-html-in-canvas) |
| media | [media.md](./media.md) | [https://www.remotion.dev/docs/media](https://www.remotion.dev/docs/media) |
| media/audio | [media-audio.md](./media-audio.md) | [https://www.remotion.dev/docs/media/audio](https://www.remotion.dev/docs/media/audio) |
| audio/sfx | [audio-sfx.md](./audio-sfx.md) | [https://www.remotion.dev/docs/audio/sfx](https://www.remotion.dev/docs/audio/sfx) |

## Rules for RemotionUI components

From official docs + `skills/remotion/remotion-markup/`:

1. **Animate with frames** — `useCurrentFrame()` + `interpolate()` / `spring()`. CSS transitions/animations do not render.
2. **`AbsoluteFill`** — full-frame layering only (scenes, backgrounds). Not for wrapping list items.
3. **`Sequence layout="none"`** — stagger inline children without absolute stacking (see `sequence.md`).
4. **`premountFor`** — premount sequences before they play (see `sequence.md`, `series.md`).
5. **`TransitionSeries`** — scene transitions; durations overlap (see `transitions-transitionseries.md`).
6. **Enter = ease-out, exit = ease-in** — see `easing.md` and `skills/remotion/remotion-markup/timing.md`.