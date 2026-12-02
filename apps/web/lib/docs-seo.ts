// Search-facing title and description for docs pages.
//
// Component frontmatter titles are short display names ("Chromatic Aberration
// Wipe") and many descriptions are prose that never says "Remotion", which is
// the word people search with. The on-page heading keeps the display name;
// only <title>, meta description and OG/Twitter text get the keyword phrase.

/** Keyword phrase per component group folder, e.g. `(transitions)`. */
const GROUP_PHRASES: Readonly<Record<string, string>> = {
  "3d": "Remotion 3D Component",
  "ai-composers": "Remotion AI Chat Scene",
  audio: "Remotion Audio Component",
  backgrounds: "Remotion Animated Background",
  captions: "Remotion Captions Component",
  charts: "Remotion Chart Animation",
  "code-and-terminal": "Remotion Code Animation",
  compositions: "Remotion Video Template",
  creator: "Remotion Creator Component",
  helpers: "Remotion Helper",
  "layouts-and-cards": "Remotion Layout Component",
  "maps-and-devices": "Remotion Map & Device Scene",
  "motion-graphics": "Remotion Motion Graphics",
  motion: "Remotion Animation",
  "paths-and-shapes": "Remotion Shape Animation",
  shaders: "Remotion Shader Effect",
  "text-effects": "Remotion Text Animation",
  transitions: "Remotion Transition",
  "ui-flows": "Remotion UI Animation",
};

export interface DocsSeoInput {
  /** fumadocs page.path, relative to content/docs. */
  path: string;
  title: string;
  description: string | undefined;
}

export interface DocsSeo {
  title: string;
  description: string | undefined;
}

const COMPONENT_PATH = /^components\/\(([^)]+)\)\/([^/]+)\.mdx?$/;

function withSuffix(description: string | undefined, suffix: string): string {
  if (description && /remotion/i.test(description)) return description;
  return description ? `${description.trim()} ${suffix}` : suffix;
}

export function getDocsSeo({ path, title, description }: DocsSeoInput): DocsSeo {
  const match = COMPONENT_PATH.exec(path.replaceAll("\\", "/"));
  const group = match?.[1];
  const phrase = group ? GROUP_PHRASES[group] : undefined;
  if (!match || !group || !phrase) return { title, description };

  const name = match[2];
  // Each group folder holds an index page named after the folder.
  if (name === group) {
    return {
      title: `Remotion ${title}`,
      description: withSuffix(description, "Copy-paste Remotion components, installed as source."),
    };
  }
  return {
    title: `${title} – ${phrase}`,
    description: withSuffix(description, `Copy-paste Remotion source: npx remotion-ui add ${name}.`),
  };
}
