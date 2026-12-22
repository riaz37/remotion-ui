# Registry Component Polish

Mandatory guide for elevating registry components to production-grade motion. Read before any registry source edit.

## Remotion docs-first gate

Before editing registry source, read in order:

1. `skills/remotion/docs/INDEX.md`
2. `skills/remotion/remotion-best-practices/SKILL.md`
3. `skills/remotion/remotion-create/video-layout.md`
4. `skills/remotion-ui/SKILL.md` + `registry.md`

Then read category-specific rules from the table below.

| Category | Mirrored docs | Skill rules |
|----------|---------------|-------------|
| Motion primitives | animating-properties, interpolate, spring, easing, use-current-frame | timing.md |
| Text primitives | + sequence | text-animations.md |
| Transitions | transitions-transitionseries, transitions | transitions.md, light-leaks.md |
| High-polish transitions | effects docs | effects.md |
| Text-heavy scenes | layout-utils | measuring-text.md |
| Media scenes | media-utils | images.md, videos.md |
| Captions | captions | subtitles.md, display-captions.md |
| Audio viz | — | audio-visualization.md |
| Maps | — | maplibre.md |
| Compositions | series, transitions-transitionseries | compositions.md, sequencing.md |
| Paths / logo | paths | path-utils |

Refresh mirror: `pnpm docs:remotion`

## Remotion-native patterns (enforce)

| Wrong | Correct |
|-------|---------|
| CSS transition / @keyframes / Tailwind animate | `useCurrentFrame()` + `interpolate()` / `spring()` with clamp |
| Per-char opacity typewriter | String slicing |
| Stagger via absolute offsets | `<Sequence from={…} layout="none">` |
| `AbsoluteFill` on list items | Flex/grid for content; `AbsoluteFill` for full-frame only |
| Guessed font size | `fitBlock()` / `textEm()` from `lib/poster` |
| CSS fake transitions in previews | Real `TransitionSeries` |
| Linear interpolate everywhere | Bézier enter `bezier(0.16, 1, 0.3, 1)`, exit ease-in |

## Polish rubric

| Dimension | Rule |
|-----------|------|
| Remotion API | Frame-driven motion only; check dense mp4 frames, not just stills |
| Idea | One motion idea per component, its own exit. Never a shared slide layout |
| Exit | Only when `holdSeconds` is set; otherwise the scene holds. Use `leaveProgress`, never pass `Infinity` to `enterProgress` |
| Field | Full-bleed flat colour from `lib/poster` (`POSTER`); background, accent and `fontFamily` are props |
| Typography | Bricolage Grotesque 800/600 via `POSTER_FONT`; size with `fitBlock`/`textEm`; small text ≥ 0.045 of the short edge |
| Sizing | Shared cap, not shared size: a long string takes more lines (`maxLines`) or shrinks only itself |
| Code | JetBrains Mono via `fitMono` + `wrapTokens`: long lines wrap instead of shrinking the listing |
| Hold | Text is never completely still (`drift`), never drifts to the frame edge |
| Visual | No navy, no glow, no radial gradients, no uppercase tracking kickers, no letter rise, no upward exit |

## Content placement rules

1. Text stays inside the frame at every aspect; overlays shrink to fit portrait width.
2. Assume user copy wraps — test at 2× default length (each harness has `-long` variants).
3. One focal slot per beat.
4. Aspect matrix: 960×540, 1920×1080, 1080×1920.
5. `overflow: hidden` only on media/decoration layers, not text parents.
6. Use `clampRectToSafeArea()` for coordinate props (spotlight targets, etc.).

## Poster palette (installers may override)

| Name | Hex | Use |
|------|-----|-----|
| Paper | `#F2F0EA` | Default field |
| Ink | `#0B0B0A` | Type on paper; terminals and dark fields |
| Red | `#E04A16` | Primary accent and full-bleed fields |
| Teal | `#35D3B5` | Data, success, secondary fields |
| Gold | `#EFB24A` | Highlights, slabs on ink |

Pick ink or paper type with `inkOn(background)` and accents with
`readableOn(background, ...)`. Overlay previews sit over `DEMO_PHOTO_SRC`,
never on a navy plate.

## Verification

```bash
npx remotion still [composition-id] --scale=0.25 --frame=[enter|hold|exit]
pnpm registry:build
pnpm --filter web build
```

Per-component checklist:

- [ ] Remotion docs gate passed
- [ ] No content cropped at enter/hold/exit
- [ ] Long-copy stress test (2× strings)
- [ ] Portrait verified where applicable
- [ ] ≥2 layered animation beats on scenes
- [ ] Preview matches installed source
