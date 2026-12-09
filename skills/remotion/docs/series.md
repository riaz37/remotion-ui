# series

> Official: [https://www.remotion.dev/docs/series](https://www.remotion.dev/docs/series)
> Source MDX: [https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/series.mdx](https://raw.githubusercontent.com/remotion-dev/remotion/main/packages/docs/docs/series.mdx)
> Mirrored: 2026-12-09

# &lt;Series&gt;


Using this component, you can easily stitch together scenes that should play sequentially after another.

## Example

### Code

```twoslash include example
const Square: React.FC<{color: string}> = () => <div></div>
// - Square
```

```tsx twoslash title="src/Example.tsx"
// @include: example-Square
import {Series} from 'remotion';

export const Example: React.FC = () => {
  return (
    <Series>
      <Series.Sequence durationInFrames={40}>
        <Square color={'#3498db'} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={20}>
        <Square color={'#5ff332'} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={70}>
        <Square color={'#fdc321'} />
      </Series.Sequence>
    </Series>
  );
};
```

### Result



## `<Series>` props

Since v4.0.443, `<Series>` is a [`<Sequence>`](/docs/sequence) under the hood and accepts all of its props, with `layout` defaulting to `"none"`.

Apart from the props listed below, all props from [`<Sequence>`](/docs/sequence) are accepted.

### `layout?`

Either `"absolute-fill"` or `"none"` _(default)_. If set to `"absolute-fill"`, the series is wrapped in an [`<AbsoluteFill>`](/docs/absolute-fill) container.

## `<Series.Sequence>` props

A `<Series.Sequence />` component accepts the following props:

### `durationInFrames`

For how many frames of the child timeline the sequence should be displayed. Children are unmounted if they are not within the time range of display. The next sequence starts after `durationInFrames / playbackRate` frames.

To loop within a series scene, put a looping `<Sequence>` inside `<Series.Sequence>`.

Only the last `<Series.Sequence />` instance is allowed to have `Infinity` as a duration, all previous one must have a positive integer.

### `offset?`

Pass a positive number to delay the beginning of the sequence. Pass a negative number to start the sequence earlier, and to overlay the sequence with the one that comes before.

The offset does not apply to sequences that come before, but the sequences that come after it will also be shifted.

**Example 1**: Pass `10` to delay the sequence by 10 frames and create a blank space of 10 frames before it.  
**Example 2**: Pass `-10` to start the sequence earlier and overlay the sequence on top of the previous one for 10 frames.

### `trimBefore?`

Trims frames from the beginning without changing where the sequence starts. See [`trimBefore`](/docs/sequence#trimbefore) on [`<Sequence>`](/docs/sequence).

### `playbackRate?`

Changes the speed of the children. Defaults to `1` and must remain constant across frames. The next sequence starts after `durationInFrames / playbackRate` frames. See [`playbackRate`](/docs/sequence#playbackrate) on [`<Sequence>`](/docs/sequence).

Setting `playbackRate` on `<Series>` speeds up the whole series, including transitions between its sequences.

### `freeze?`

Freezes the children of the sequence at the specified frame. See [`freeze`](/docs/sequence#freeze) on [`<Sequence>`](/docs/sequence).

### `layout?`

Either `"absolute-fill"` _(default)_ or `"none"` By default, your sequences will be absolutely positioned, so they will overlay each other. If you would like to opt out of it and handle layouting yourself, pass `layout="none"`.

### `style?`

CSS styles to be applied to the container. If `layout` is set to `none`, there is no container and setting this style is not allowed.

### `className?`

A class name to be applied to the container. If `layout` is set to `none`, there is no container and setting this style is not allowed.

### `showInTimeline?`

Whether this sequence should be shown in the timeline in the Studio. See [`showInTimeline`](/docs/sequence#showintimeline).

### `premountFor?`

[Premount](/docs/player/premounting) the sequence for a set number of frames.
The [Studio default](/docs/player/premounting#default-premounting-in-studio) is `2` seconds starting in v4.0.535. The general default, used by the [Player](/docs/player/premounting#default-premounting-in-the-player), is `0` seconds in v4 and `2` seconds in [v5](/docs/5-0-migration#default-premount-duration-is-now-2-seconds). Seconds are converted to frames. An explicit `premountFor` takes precedence.

### `ref?`

You can add a [React ref](https://react.dev/learn/manipulating-the-dom-with-refs) to a `<Series.Sequence>`. If you use TypeScript, you need to type it with `HTMLDivElement`:

```tsx twoslash title="src/Example.tsx"
const Square: React.FC<{
  color: string;
}> = () => null;
import React, {useRef} from 'react';
import {Series} from 'remotion';

export const Example: React.FC = () => {
  const first = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);

  return (
    <Series>
      <Series.Sequence durationInFrames={40} ref={first}>
        <Square color={'#3498db'} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={20} ref={second}>
        <Square color={'#5ff332'} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={70}>
        <Square color={'#fdc321'} />
      </Series.Sequence>
    </Series>
  );
};
```

## Compatibility



## See also

- [Source code for this function](https://github.com/remotion-dev/remotion/blob/main/packages/core/src/series/index.tsx)
- [`<Sequence />`](/docs/sequence)