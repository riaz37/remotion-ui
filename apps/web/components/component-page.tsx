import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { CodeSnippet } from "@/components/docs/code-snippet";
import { SceneMonitorPreview } from "@/components/docs/scene-monitor-preview";
import { ATLAS_LANES, getAtlasMeta } from "@/lib/atlas";
import { getComponentDocPath } from "@/lib/component-doc-path";
import { getComponentReference } from "@/lib/component-reference";
import { hasCompositionPlayground } from "@/lib/composition-playground";
import { laneAccent } from "@/lib/lane-visuals";
import { previewFrames, previewMeta } from "@/lib/preview-config";
import { source } from "@/lib/source";
import { CompositionPlaygroundSection } from "./composition-playground-section";
import { InstallCommand } from "./install-command";
import { PropsTable } from "./props-table";
import { ProCallout } from "./pro-callout";
import { SponsorSlot } from "./sponsor-slot";

const categoryLabels = {
  primitive: "Primitive",
  scene: "Scene",
  composition: "Composition",
  utility: "Utility",
} as const;

type ComponentPageProps = {
  name: string;
  preview?: ComponentType<Record<string, unknown>>;
  /** In 30 fps frames, like `PREVIEW_META`. */
  durationInFrames?: number;
  previewWidth?: number;
  previewHeight?: number;
  previewLoop?: boolean;
  inputProps?: Record<string, unknown>;
  children?: ReactNode;
};

export function ComponentPage({
  name,
  preview,
  durationInFrames,
  previewWidth,
  previewHeight,
  previewLoop = true,
  inputProps,
  children,
}: ComponentPageProps) {
  // Framing comes from `preview-config`, the same table the atlas tiles and
  // the render harness read, so a doc page can never play a component at a
  // size or length nobody else uses.
  const meta = previewMeta(name);
  const atlas = getAtlasMeta(name);
  const previewNode = preview ? (
    <SceneMonitorPreview
      name={name}
      component={preview}
      durationInFrames={
        durationInFrames === undefined
          ? meta.durationInFrames
          : previewFrames(durationInFrames, meta.fps)
      }
      fps={meta.fps}
      previewWidth={previewWidth ?? meta.width}
      previewHeight={previewHeight ?? meta.height}
      previewLoop={previewLoop}
      inputProps={inputProps}
      lane={atlas?.lane}
    />
  ) : null;

  const reference = getComponentReference(name);

  const categoryLabel = reference ? categoryLabels[reference.category] : null;
  const metaParts = [
    categoryLabel ? { key: "category", label: categoryLabel } : null,
    // "Primitive · Primitives" says the same thing twice; keep only the category.
    atlas?.lane && ATLAS_LANES[atlas.lane].label !== `${categoryLabel}s`
      ? {
          key: "lane",
          label: ATLAS_LANES[atlas.lane].label,
          lane: atlas.lane,
        }
      : null,
    atlas?.tier === "advanced"
      ? { key: "tier", label: "Advanced" }
      : null,
  ].filter((part): part is NonNullable<typeof part> => Boolean(part));

  const playgroundNode = hasCompositionPlayground(name) ? (
    <CompositionPlaygroundSection name={name} />
  ) : null;

  return (
    <>
      {metaParts.length > 0 ? (
        <p className="not-prose mb-6 text-sm text-fd-muted-foreground">
          {metaParts.map((part, i) => (
            <span key={part.key}>
              {i > 0 ? (
                <span className="mx-2 text-fd-border" aria-hidden>
                  ·
                </span>
              ) : null}
              <span
                className={part.key === "tier" ? "text-[var(--bay-phosphor)]" : ""}
                style={
                  part.key === "lane" && part.lane
                    ? { color: laneAccent(part.lane) }
                    : undefined
                }
              >
                {part.label}
              </span>
            </span>
          ))}
        </p>
      ) : null}

      {playgroundNode ? (
        <div className="not-prose mb-8 space-y-6">
          <InstallCommand name={name} />
          {playgroundNode}
          {children ? (
            <div className="text-fd-muted-foreground">{children}</div>
          ) : null}
        </div>
      ) : preview ? (
        <div className="not-prose mb-8 space-y-6">
          {previewNode}
          <InstallCommand name={name} />
          {children ? (
            <div className="text-fd-muted-foreground">{children}</div>
          ) : null}
        </div>
      ) : (
        <>
          <InstallCommand name={name} />
          {children ? (
            <div className="text-fd-muted-foreground">{children}</div>
          ) : null}
        </>
      )}

      {reference?.note ? (
        <blockquote className="my-6 rounded-md border border-[var(--bay-border)] bg-[var(--bay-surface)] px-4 py-3 text-sm text-fd-muted-foreground">
          {reference.note}
        </blockquote>
      ) : null}

      {reference ? (
        <>
          <h2 id="agent-notes" className="docs-section-heading mt-10 scroll-m-20">
            Agent notes
          </h2>
          <p className="mt-2 text-sm text-fd-muted-foreground">
            Install first, then import the copied source component locally.{" "}
            <Link href="/docs/ai" className="link-phosphor">
              AI guide →
            </Link>
          </p>
          <div className="mt-4">
            <CodeSnippet label="Import" code={getAiImportPath(name)} />
          </div>
          <ul className="mt-4 space-y-1.5 text-sm text-fd-muted-foreground">
            <li>Use when: {getAiUseCase(name, reference.category, atlas?.lane)}.</li>
            <li>
              Customize: {getAiCustomizationKnobs(reference.props)}.
            </li>
            <li>
              Rule: do not import this component from the{" "}
              <code className="font-[family-name:var(--font-mono)]">
                remotion-ui
              </code>{" "}
              npm package; it is copied into your project.
            </li>
          </ul>

          <h2 id="usage" className="docs-section-heading mt-10 scroll-m-20">
            Usage
          </h2>
          <CodeSnippet label="Example" code={reference.usage} />

          <h2 id="api-reference" className="docs-section-heading mt-10 scroll-m-20">
            API Reference
          </h2>
          <PropsTable props={reference.props} />

          {reference.related && reference.related.length > 0 ? (
            <>
              <h2 id="related" className="docs-section-heading mt-10 scroll-m-20">
                Related
              </h2>
              <div className="not-prose flex flex-wrap gap-2">
                {reference.related.map((slug) => (
                  <Link
                    key={slug}
                    href={getComponentDocPath(slug)}
                    className="rounded-md border border-[var(--bay-border)] px-3 py-1.5 text-sm transition-colors hover:border-[var(--bay-border-strong)]"
                  >
                    {source.getPage(["components", slug])?.data.title ?? slug}
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : null}

      <ProCallout />
      <SponsorSlot />
    </>
  );
}

/**
 * TOC entries for the JSX headings above. Must mirror their render conditions
 * and `id`s, since fumadocs only extracts headings written in the MDX itself.
 */
export function getComponentPageToc(
  name: string,
): { title: string; url: string; depth: number }[] {
  const reference = getComponentReference(name);
  if (!reference) return [];
  return [
    { title: "Agent notes", url: "#agent-notes", depth: 2 },
    { title: "Usage", url: "#usage", depth: 2 },
    { title: "API Reference", url: "#api-reference", depth: 2 },
    ...(reference.related && reference.related.length > 0
      ? [{ title: "Related", url: "#related", depth: 2 }]
      : []),
  ];
}

function getAiImportPath(slug: string): string {
  const ref = getComponentReference(slug);
  const atlas = getAtlasMeta(slug);
  if (atlas?.lane === "reels" || ref?.category === "composition") {
    return `@/compositions/${slug}`;
  }
  if (ref?.category === "scene") {
    return `@/remotion/scenes/${slug}`;
  }
  if (ref?.category === "utility") {
    return `@/remotion/lib/${slug}`;
  }
  return `@/remotion/primitives/${slug}`;
}

function getAiUseCase(
  slug: string,
  category: ComponentReferenceCategory,
  lane?: string,
): string {
  if (slug.includes("caption") || slug.includes("karaoke")) {
    return "captioned videos, social clips, and synced text scenes";
  }
  if (
    slug.includes("chart") ||
    slug.includes("metric") ||
    slug.includes("counter") ||
    slug.includes("data")
  ) {
    return "data stories, metrics, charts, and numeric proof points";
  }
  if (
    slug.includes("audio") ||
    slug.includes("waveform") ||
    slug.includes("audiogram") ||
    slug.includes("podcast")
  ) {
    return "audio-first videos, podcast clips, and waveform visuals";
  }
  if (lane === "cuts" || slug.startsWith("transition-")) {
    return "scene transitions and composition pacing";
  }
  if (lane === "3d") {
    return "3D product shots and WebGL scenes rendered frame by frame";
  }
  if (lane === "motion") {
    return "After Effects-style motion graphics built from composable, keyframeable operators";
  }
  if (lane === "shaders") {
    return "full-frame shader backgrounds and ambient GPU fields";
  }
  if (lane === "spatial" || slug.startsWith("map-")) {
    return "map scenes, routes, markers, and spatial storytelling";
  }
  if (category === "composition") {
    return "complete video templates that can be customized as source";
  }
  if (category === "scene") {
    return "full-frame scenes, overlays, cards, and reusable video sections";
  }
  return "frame-level motion primitives and reusable animation wrappers";
}

type ComponentReferenceCategory =
  | "primitive"
  | "scene"
  | "composition"
  | "utility";

function getAiCustomizationKnobs(props: { name: string }[]): string {
  const propNames = props
    .map((prop) => prop.name)
    .filter((propName) => propName !== "children")
    .slice(0, 4);

  if (propNames.length === 0) {
    return "edit the copied source file for timing, layout, colors, and typography";
  }

  return `${propNames.join(", ")}, plus copied source for timing, layout, colors, and typography`;
}
