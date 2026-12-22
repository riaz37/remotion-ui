import { AbsoluteFill } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { transitionFade } from "@/remotion/primitives/transition-fade";
import { CodeReveal } from "@/remotion/scenes/code-reveal";
import { TitleCard } from "@/remotion/scenes/title-card";
import { DURATION } from "@/remotion/lib/motion-tokens";
import { useFramesAt30 } from "@/remotion/lib/timing";

const CODE = `npx remotion-ui@latest add hero-loop
pnpm remotion render src/index.ts HeroLoop out/hero.mp4`;

const SCENE_DURATIONS = {
  title: 75,
  code: 105,
} as const;

export const LandingCodeShowcase: React.FC = () => {
  const at = useFramesAt30();
  const fade = transitionFade({ durationInFrames: at(DURATION.fast) });

  return (
    <AbsoluteFill style={{ background: "#0B0B0A" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.title)}>
          <TitleCard title="Install. Edit. Render." subtitle="Source you own" />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...fade} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.code)}>
          <CodeReveal code={CODE} title="install.sh" language="bash" />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
