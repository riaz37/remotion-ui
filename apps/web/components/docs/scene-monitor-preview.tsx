"use client";

import type { PlayerRef } from "@remotion/player";
import type { ComponentType, CSSProperties } from "react";
import { useEffect, useRef } from "react";
import { ScaledPlayerStage } from "@/components/studio/scaled-player-stage";
import type { AtlasLane } from "@/lib/atlas";
import { laneAccent } from "@/lib/lane-visuals";

type SceneMonitorPreviewProps = {
  name: string;
  component: ComponentType<Record<string, unknown>>;
  durationInFrames: number;
  fps: number;
  previewWidth: number;
  previewHeight: number;
  inputProps?: Record<string, unknown>;
  previewLoop?: boolean;
  lane?: AtlasLane;
};

export function SceneMonitorPreview({
  name,
  component,
  durationInFrames,
  fps,
  previewWidth,
  previewHeight,
  inputProps = {},
  previewLoop = true,
  lane,
}: SceneMonitorPreviewProps) {
  const playerRef = useRef<PlayerRef>(null);
  const meta = `${fps}fps · ${previewWidth}×${previewHeight}`;

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return;

    const id = window.requestAnimationFrame(() => player.play());
    return () => window.cancelAnimationFrame(id);
  }, [component, durationInFrames, inputProps]);

  return (
    <div className="not-prose overflow-hidden rounded-lg border border-[var(--bay-border-strong)] bg-[var(--bay-surface)] shadow-[0_1px_0_oklch(1_0_0/0.05)_inset,0_10px_28px_oklch(0_0_0/0.35)]">
      <div className="flex items-center justify-between border-b border-[var(--bay-border)] px-4 py-2">
        <span className="font-[family-name:var(--font-mono)] text-[0.6875rem] font-medium text-fd-foreground">
          {name}
        </span>
        <span className="text-mono-xs text-fd-muted-foreground">{meta}</span>
      </div>
      {/*
        The stage is matted rather than run flush to the card edge: a dark preview
        against dark page chrome has no edge of its own, so the mat and the hairline
        below are what make the frame read as an object instead of a hole.
      */}
      <div className="p-2.5">
        {/*
          The mat's ring carries the lane colour: it is the one edge the eye
          already reads as the frame, so category identity needs no new chrome.
        */}
        <div
          style={
            {
              "--lane-accent": lane
                ? laneAccent(lane)
                : "var(--bay-border-strong)",
            } as CSSProperties
          }
          className="overflow-hidden rounded-md ring-1 ring-[var(--lane-accent)]"
        >
      <ScaledPlayerStage
        playerRef={playerRef}
        component={component}
        durationInFrames={durationInFrames}
        fps={fps}
        width={previewWidth}
        height={previewHeight}
        inputProps={inputProps}
        loop={previewLoop}
      />
        </div>
      </div>
    </div>
  );
}
