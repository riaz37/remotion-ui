import { describe, expect, it } from "vitest";
import { getDocsSeo } from "./docs-seo";

describe("getDocsSeo", () => {
  it("adds the Remotion keyword phrase to a component page title", () => {
    const seo = getDocsSeo({
      path: "components/(transitions)/chromatic-aberration-wipe.mdx",
      title: "Chromatic Aberration Wipe",
      description: "A slide hard enough to pull the colour channels apart.",
    });
    expect(seo.title).toBe("Chromatic Aberration Wipe – Remotion Transition");
  });

  it("appends the install command when the description never says Remotion", () => {
    const seo = getDocsSeo({
      path: "components/(transitions)/chromatic-aberration-wipe.mdx",
      title: "Chromatic Aberration Wipe",
      description: "A slide hard enough to pull the colour channels apart.",
    });
    expect(seo.description).toBe(
      "A slide hard enough to pull the colour channels apart. Copy-paste Remotion source: npx remotion-ui add chromatic-aberration-wipe.",
    );
  });

  it("keeps a description that already mentions Remotion", () => {
    const description = "Lit WebGL scenes built on @remotion/three.";
    const seo = getDocsSeo({
      path: "components/(3d)/product-turntable-3d.mdx",
      title: "Product Turntable 3D",
      description,
    });
    expect(seo.description).toBe(description);
  });

  it("titles a category index page as a Remotion collection", () => {
    const seo = getDocsSeo({
      path: "components/(transitions)/transitions.mdx",
      title: "Transitions",
      description: "Scene-to-scene cuts.",
    });
    expect(seo.title).toBe("Remotion Transitions");
    expect(seo.description).toBe(
      "Scene-to-scene cuts. Copy-paste Remotion components, installed as source.",
    );
  });

  it("leaves pages outside component groups untouched", () => {
    const input = {
      path: "cli.mdx",
      title: "CLI",
      description: "Commands.",
    };
    expect(getDocsSeo(input)).toEqual({ title: "CLI", description: "Commands." });
    const browse = { path: "components/browse.mdx", title: "Browse", description: "All." };
    expect(getDocsSeo(browse)).toEqual({ title: "Browse", description: "All." });
  });

  it("leaves a component in an unmapped group untouched", () => {
    const input = { path: "components/(new-group)/x.mdx", title: "X", description: "Y." };
    expect(getDocsSeo(input)).toEqual({ title: "X", description: "Y." });
  });

  it("handles Windows-style separators and a missing description", () => {
    const seo = getDocsSeo({
      path: "components\\(text-effects)\\counter.mdx",
      title: "Counter",
      description: undefined,
    });
    expect(seo.title).toBe("Counter – Remotion Text Animation");
    expect(seo.description).toBe("Copy-paste Remotion source: npx remotion-ui add counter.");
  });
});
