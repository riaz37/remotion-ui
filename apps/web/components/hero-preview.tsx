"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { useEffect, useRef } from "react";
import { previewMeta } from "@/lib/preview-config";
import { PreviewPanel } from "./preview-panel";
import { HeroLoopPreview } from "./previews/hero-loop";

const HERO_META = previewMeta("hero-loop");

export function HeroPreview() {
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const id = window.requestAnimationFrame(() => player.play());
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <PreviewPanel title="Live preview" aspectRatio="16 / 9">
      <Player
        ref={playerRef}
        component={HeroLoopPreview}
        durationInFrames={HERO_META.durationInFrames}
        fps={HERO_META.fps}
        compositionWidth={1920}
        compositionHeight={1080}
        style={{ width: "100%", height: "100%", display: "block" }}
        controls={false}
        loop
        autoPlay
        clickToPlay={false}
        initiallyMuted
        showPosterWhenUnplayed={false}
        acknowledgeRemotionLicense
      />
    </PreviewPanel>
  );
}
