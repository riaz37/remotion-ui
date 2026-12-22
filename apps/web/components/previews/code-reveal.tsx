"use client";

import { CodeReveal } from "../../registry/bases/default/scenes/code-reveal";

/** Written by 3s, bands by 3.6s; `holdSeconds={4.62}` wipes it across frame 148 of 165. */
export const CodeRevealPreview: React.FC = () => (
  <CodeReveal
    title="explainer.tsx"
    code={`import { CalloutSpotlight } from "@/remotion/scenes";

export const Explainer = () => (
  <CalloutSpotlight
    title="Explain the action"
    target={{ x: 520, y: 260 }}
  />
);`}
    highlightedLines={[4, 5, 6]}
    holdSeconds={4.62}
  />
);
