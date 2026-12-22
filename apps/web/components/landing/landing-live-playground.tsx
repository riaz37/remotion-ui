"use client";

import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import { SocialClip } from "@/registry/bases/default/compositions/social-clip";
import {
  DEMO_COPY,
  DEMO_LOGO_SRC,
  DEMO_SOCIAL_CLIP_CAPTIONS,
} from "@/lib/demo-assets";
import { getComponentReference } from "@/lib/component-reference";
import { useDemoAudioSrc } from "@/lib/demo-assets-audio";
import { getCompositionPlaygroundMeta } from "@/lib/composition-playground";
import { previewFrames, previewMeta } from "@/lib/preview-config";
import { siteConfig } from "@/lib/site-config";
import { ProgramMonitorWorkspace } from "@/components/studio/program-monitor-workspace";
import { LandingSection } from "@/components/landing/landing-section";

/** Playground lengths are authored at 30 fps; play at the docs preview rate. */
const PLAYGROUND_FPS = previewMeta("social-clip").fps;

const BASE_PROPS = {
  captions: DEMO_SOCIAL_CLIP_CAPTIONS,
  logoSrc: DEMO_LOGO_SRC,
  hookTitle: DEMO_COPY.productLaunch.title,
  hookSubtitle: DEMO_COPY.productLaunch.subtitle,
  podcastTitle: siteConfig.name,
  ctaTitle: siteConfig.name,
  ctaLabel: DEMO_COPY.endCard.ctaLabel,
  ctaUrl: DEMO_COPY.endCard.ctaUrl,
};

const EDITABLE = ["hookTitle", "hookSubtitle", "ctaLabel", "logoSrc"] as const;

export function LandingLivePlayground() {
  const meta = getCompositionPlaygroundMeta("social-clip");
  const reference = getComponentReference("social-clip");

  const [values, setValues] = useState<Record<string, string>>(() => ({
    hookTitle: String(BASE_PROPS.hookTitle),
    hookSubtitle: String(BASE_PROPS.hookSubtitle),
    ctaLabel: String(BASE_PROPS.ctaLabel),
    logoSrc: String(BASE_PROPS.logoSrc),
  }));

  const audioSrc = useDemoAudioSrc();

  const inputProps = useMemo(
    () => ({ ...BASE_PROPS, audioSrc, ...values }),
    [audioSrc, values],
  );

  const usageSnippet = useMemo(() => {
    const propLines = EDITABLE.map((propName) => {
      const value = values[propName];
      if (!value) return null;
      return `  ${propName}="${value}"`;
    })
      .filter(Boolean)
      .join("\n");

    return `import { SocialClip } from "@/compositions/social-clip";

<SocialClip
${propLines}
/>`;
  }, [values]);

  // Shared in-memory copy; see lib/demo-assets-audio.ts.
  if (!meta || !reference || !audioSrc) return null;

  const fields = EDITABLE.map((name) => {
    const propDef = reference.props.find((p) => p.name === name);
    return {
      name,
      value: values[name] ?? "",
      onChange: (value: string) =>
        setValues((current) => ({ ...current, [name]: value })),
      placeholder: propDef?.description,
    };
  });

  return (
    <LandingSection
      title="Tweak the clip"
      lead="Drag props on a real composition. Watch the monitor update frame by frame."
      layout="wide"
      showTopPerforation={false}
    >
      <ProgramMonitorWorkspace
        label="social-clip"
        component={SocialClip as ComponentType<Record<string, unknown>>}
        durationInFrames={previewFrames(meta.durationInFrames, PLAYGROUND_FPS)}
        fps={PLAYGROUND_FPS}
        width={meta.previewWidth}
        height={meta.previewHeight}
        inputProps={inputProps}
        fields={fields}
        usageSnippet={usageSnippet}
      />
    </LandingSection>
  );
}
