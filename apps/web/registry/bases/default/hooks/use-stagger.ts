import { staggerDelay, useDefaultFrames } from "@/remotion/lib/timing";

export type UseStaggerOptions = {
  index: number;
  staggerInFrames?: number;
  baseDelayInFrames?: number;
};

export function useStagger({
  index,
  staggerInFrames: staggerProp,
  baseDelayInFrames = 0,
}: UseStaggerOptions): number {
  const staggerInFrames = useDefaultFrames(staggerProp, 8);
  return staggerDelay(index, staggerInFrames, baseDelayInFrames);
}
