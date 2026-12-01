import type { FC } from "react";
import { Intro } from "../registry/bases/default/compositions/intro";
import { Showcase } from "../registry/bases/default/compositions/showcase";
import { HeroLoop } from "../registry/bases/default/compositions/hero-loop";
import { SocialClip } from "../registry/bases/default/compositions/social-clip";
import { DataStory } from "../registry/bases/default/compositions/data-story";
import { CreatorReel } from "../registry/bases/default/compositions/creator-reel";
import { PodcastClip } from "../registry/bases/default/compositions/podcast-clip";
import { HeroDeviceAssemble } from "../registry/bases/default/compositions/hero-device-assemble";
import { EcosystemOrbit } from "../registry/bases/default/compositions/ecosystem-orbit";
import { BentoPan } from "../registry/bases/default/compositions/bento-pan";
import { BrowserFlow } from "../registry/bases/default/compositions/browser-flow";
import { AiGenerationCanvas } from "../registry/bases/default/compositions/ai-generation-canvas";
import { AiComposerShowcase } from "../registry/bases/default/compositions/ai-composer-showcase";
import { LiveCodeSplit } from "../registry/bases/default/compositions/live-code-split";
import { DeployReveal } from "../registry/bases/default/compositions/deploy-reveal";
import { DashboardPopulate } from "../registry/bases/default/compositions/dashboard-populate";
import { PricingFocus } from "../registry/bases/default/compositions/pricing-focus";
import { LandingCodeShowcase } from "../registry/bases/default/compositions/landing-code-showcase";
import { ToolMenuSlide } from "../registry/bases/default/compositions/tool-menu-slide";
import { ImageExpand } from "../registry/bases/default/compositions/image-expand";

/**
 * `remotion-ui add` registers each composition in the user's Root.tsx as
 * `<Composition component={X} ... />` with no defaultProps. That only
 * typechecks (and only renders with real data) when every prop is optional,
 * so each composition must be assignable to a component that takes no props.
 * Checked by `tsc` (pnpm lint); registry-dependencies.test.ts keeps this list
 * in sync with registry.json.
 */
export const COMPOSITIONS_WITHOUT_REQUIRED_PROPS: Record<
  string,
  FC<Record<string, never>>
> = {
  "intro": Intro,
  "showcase": Showcase,
  "hero-loop": HeroLoop,
  "social-clip": SocialClip,
  "data-story": DataStory,
  "creator-reel": CreatorReel,
  "podcast-clip": PodcastClip,
  "hero-device-assemble": HeroDeviceAssemble,
  "ecosystem-orbit": EcosystemOrbit,
  "bento-pan": BentoPan,
  "browser-flow": BrowserFlow,
  "ai-generation-canvas": AiGenerationCanvas,
  "ai-composer-showcase": AiComposerShowcase,
  "live-code-split": LiveCodeSplit,
  "deploy-reveal": DeployReveal,
  "dashboard-populate": DashboardPopulate,
  "pricing-focus": PricingFocus,
  "landing-code-showcase": LandingCodeShowcase,
  "tool-menu-slide": ToolMenuSlide,
  "image-expand": ImageExpand,
};
