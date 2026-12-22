import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { scaleFont } from "@/remotion/lib/layout";
import { springSmooth } from "@/remotion/lib/springs";
import { useDefaultFrames } from "@/remotion/lib/timing";

export type TrackingInProps = {
  text: string;
  durationInFrames?: number;
  delayInFrames?: number;
  fromTracking?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  fontFamily?: string;
};

export const TrackingIn: React.FC<TrackingInProps> = ({
  text,
  durationInFrames: durationInFramesProp,
  delayInFrames = 0,
  fromTracking = 0.28,
  fontSize: fontSizeProp,
  color = "#f4f4f5",
  fontWeight = 600,
  fontFamily,
}) => {
  const durationInFrames = useDefaultFrames(durationInFramesProp, 28);
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const fontSize = fontSizeProp ?? scaleFont(84, width);
  const progress = spring({
    fps,
    frame,
    config: springSmooth,
    delay: delayInFrames,
    durationInFrames,
  });
  const letterSpacing = `${fromTracking * (1 - progress)}em`;
  const blur = (1 - progress) * 6;
  const opacity = Math.min(1, progress * 1.15);

  return (
    <span
      style={{
        fontSize,
        fontWeight,
        color,
        lineHeight: 1.15,
        letterSpacing,
        // The widest state of a tracking entrance is its *first* frame, so a
        // wrappable line rewraps as the tracking closes — words drop up a line
        // mid-animation, which is the one thing this effect must not do. The
        // caller reserves the width; the span never reflows.
        whiteSpace: "nowrap",
        opacity,
        filter: blur > 0.1 ? `blur(${blur}px)` : undefined,
        ...(fontFamily ? { fontFamily } : {}),
      }}
    >
      {text}
    </span>
  );
};
