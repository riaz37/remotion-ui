# effects

> Official: [https://www.remotion.dev/docs/effects](https://www.remotion.dev/docs/effects)
> Source MDX: [https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/effects/index.mdx](https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/effects/index.mdx)
> Mirrored: 2026-12-09

# @remotion/effects

[Effects](/docs/effects) that can be applied to Remotion-based canvas components.



## Supported components

Pass effects through the `effects` prop of these components:

- [`<Solid>`](/docs/solid)
- [`<HtmlInCanvas>`](/docs/remotion/html-in-canvas)
- [`<Video>`](/docs/media/video)
- [`<Img>`](/docs/img)
- [`<CanvasImage>`](/docs/canvasimage)
- [`<AnimatedImage>`](/docs/animatedimage)
- [`<Gif>`](/docs/gif/gif)
- [`<RemotionRiveCanvas>`](/docs/rive/remotionrivecanvas)
- [`@remotion/shapes` components](/docs/shapes) (from v4.0.474)

## Effect resolution

Use `effectsOutputSize` to set the pixel dimensions used by an effect chain. See [Effects output size](/docs/effects/output-size) for examples with components and transition presentations.

## Effects

Browse the [Effects library](/effects) for previews, examples, and options for each effect.

## Creating custom effects

To build your own effect, use [`createEffect()`](/docs/create-effect) from `remotion`. It creates a custom effect factory and uses [`InteractivitySchema`](/docs/interactivity-schema) for Studio controls.

## License

[Remotion License](https://remotion.dev/license)