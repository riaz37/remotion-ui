import { AbsoluteFill } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { transitionFade } from "@/remotion/primitives/transition-fade";
import { DURATION } from "@/remotion/lib/motion-tokens";
import { AnimatedBarChart } from "@/remotion/scenes/animated-bar-chart";
import { AutoFitTitle } from "@/remotion/scenes/auto-fit-title";
import { CaptionBumper } from "@/remotion/scenes/caption-bumper";
import { EndCard } from "@/remotion/scenes/end-card";
import { MetricTicker, type MetricTickerItem } from "@/remotion/scenes/metric-ticker";
import { TimelineSteps, type TimelineStep } from "@/remotion/scenes/timeline-steps";
import type { ChartDatum } from "@/remotion/lib/chart-utils";
import { useFramesAt30 } from "@/remotion/lib/timing";

/** One flat colour owns each scene; the accents are the ones that read on it. */
const COLORS = {
  bg: "#0B0B0A",
  hookBg: "#E04A16",
  hookAccent: "#EFB24A",
  chartBg: "#F2F0EA",
  chartBar: "#E04A16",
  tickerBg: "#0B0B0A",
  tickerAccent: "#35D3B5",
  timelineBg: "#EFB24A",
  timelineAccent: "#0B0B0A",
  insightBg: "#35D3B5",
  insightAccent: "#0B0B0A",
  endBg: "#E04A16",
  endAccent: "#EFB24A",
} as const;

/**
 * 68 + 108 + 88 + 88 + 66 + 62 − 5×12 = 420, and the hook/chart split is
 * 84 + 92 rather than 68 + 108: at 68 the hook's cut landed one seventh into
 * the clip, which is where the docs tile samples its opening frame — the
 * chart's first bar had not sprung yet and the frame was very nearly empty.
 */
const SCENE_DURATIONS = {
  hook: 84,
  chart: 92,
  metrics: 88,
  timeline: 88,
  insight: 66,
  end: 62,
} as const;


// Sample data so the composition renders as soon as `add` registers it.
const DEFAULT_BAR_DATA: ChartDatum[] = [
  { label: "Shorts", value: 124000, delta: "+32%" },
  { label: "Podcast", value: 82000, delta: "+11%" },
  { label: "Docs", value: 64000, delta: "+4%" },
  { label: "Launch", value: 48000, delta: "-6%" },
];

const DEFAULT_METRICS: MetricTickerItem[] = [
  {
    label: "Views",
    value: 124000,
    delta: "+18%",
    trend: [62, 71, 68, 84, 96, 112, 124],
  },
  {
    label: "Watch time",
    value: 48,
    suffix: "min",
    delta: "+6%",
    trend: [39, 41, 40, 43, 45, 44, 48],
  },
  {
    label: "Shares",
    value: 3200,
    delta: "-4%",
    trend: [3.6, 3.5, 3.7, 3.4, 3.3, 3.35, 3.2],
  },
];

const DEFAULT_STEPS: TimelineStep[] = [
  { title: "Hook", description: "Lead with the sharpest insight." },
  { title: "Proof", description: "Show the chart and metrics." },
  { title: "CTA", description: "Close with one clear next step." },
];

export type DataStoryProps = {
  title?: string;
  subtitle?: string;
  barData?: ChartDatum[];
  metrics?: MetricTickerItem[];
  steps?: TimelineStep[];
  chartTitle?: string;
  metricsTitle?: string;
  timelineTitle?: string;
  insight?: string;
  insightEyebrow?: string;
  ctaTitle?: string;
  ctaLabel?: string;
};

export const DataStory: React.FC<DataStoryProps> = ({
  title = "Quarterly reach by channel",
  subtitle = "Short-form climbed while long-form held attention",
  barData = DEFAULT_BAR_DATA,
  metrics = DEFAULT_METRICS,
  steps = DEFAULT_STEPS,
  chartTitle = "Views by format",
  metricsTitle = "Signals that mattered",
  timelineTitle = "How we read the quarter",
  insight = "Short-form drove reach; long-form kept attention.",
  insightEyebrow = "Takeaway",
  ctaTitle = "Turn your data into motion",
  ctaLabel,
}) => {
  const at = useFramesAt30();
  const FADE = transitionFade({ durationInFrames: at(DURATION.fast) });
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.hook)}>
          <AutoFitTitle
            title={title}
            subtitle={subtitle}
            // The hook leaves before the cut instead of during it: exit runs
            // frames 58–70 at 30fps, and the crossfade to the chart only starts
            // at frame 72 (84 − 12). Without this the hook headline and the
            // chart's own title are both legible for the whole 12-frame overlap.
            holdSeconds={58 / 30}
            accentColor={COLORS.hookAccent}
            backgroundColor={COLORS.hookBg}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.chart)}>
          <AnimatedBarChart
            title={chartTitle}
            data={barData}
            backgroundColor={COLORS.chartBg}
            barColor={COLORS.chartBar}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.metrics)}>
          <MetricTicker
            title={metricsTitle}
            metrics={metrics}
            backgroundColor={COLORS.tickerBg}
            accentColor={COLORS.tickerAccent}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.timeline)}>
          <TimelineSteps
            // Three steps walked inside an 88-frame window.
            speed={1.5}
            title={timelineTitle}
            steps={steps}
            backgroundColor={COLORS.timelineBg}
            accentColor={COLORS.timelineAccent}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.insight)}>
          <CaptionBumper
            text={insight}
            eyebrow={insightEyebrow}
            backgroundColor={COLORS.insightBg}
            accentColor={COLORS.insightAccent}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition {...FADE} />
        <TransitionSeries.Sequence durationInFrames={at(SCENE_DURATIONS.end)}>
          <EndCard
            speed={1.4}
            title={ctaTitle}
            cta={ctaLabel}
            backgroundColor={COLORS.endBg}
            accentColor={COLORS.endAccent}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
