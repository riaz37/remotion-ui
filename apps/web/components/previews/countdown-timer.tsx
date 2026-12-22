"use client";

import { CountdownTimer } from "../../registry/bases/default/scenes/countdown-timer";
import { PreviewFrame } from "./preview-frame";

/** Three seconds, so the loop gets to zero and shows the last word. */
export const CountdownTimerPreview: React.FC = () => (
  <PreviewFrame lane="blocks" padding={0}>
    <CountdownTimer from={3} label="Starting in" zeroLabel="Live" />
  </PreviewFrame>
);
