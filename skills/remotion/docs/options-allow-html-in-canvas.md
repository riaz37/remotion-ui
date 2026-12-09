# options/allow-html-in-canvas

> Official: [https://www.remotion.dev/docs/options/allow-html-in-canvas](https://www.remotion.dev/docs/options/allow-html-in-canvas)
> Source MDX: [https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/options/allow-html-in-canvas.mdx](https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/options/allow-html-in-canvas.mdx)
> Mirrored: 2026-12-09

# Allow HTML-in-canvas for client-side rendering

When client-side rendering is enabled in the Studio, allow the experimental Chromium HTML-in-canvas API to be used for capturing frames. See [HTML-in-canvas docs](/docs/client-side-rendering/html-in-canvas).

## CLI flag

```text
--allow-html-in-canvas
```

The following CLI commands accept this option:

- [`remotion studio`](/docs/cli/studio)
- [`remotion bundle`](/docs/cli/bundle)

## APIs that have this option

The following APIs accept this option:

- [`renderMediaOnWeb()`](/docs/web-renderer/render-media-on-web#allowhtmlincanvas)
- [`renderStillOnWeb()`](/docs/web-renderer/render-still-on-web#allowhtmlincanvas)

## Config file

```ts twoslash title="remotion.config.ts"
import {Config} from '@remotion/cli/config';
Config.setAllowHtmlInCanvasEnabled(true);
```

## See also

- [All options](/docs/options)