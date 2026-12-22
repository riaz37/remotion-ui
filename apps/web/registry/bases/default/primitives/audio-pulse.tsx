import { useAudioAmplitude } from "@/remotion/lib/audio-viz-utils";

export type AudioPulseProps = {
  src: string;
  size?: number;
  color?: string;
  ringCount?: number;
  sensitivity?: number;
  /**
   * Optional frame override.
   * Pass a parent `frame` when using inside `<Sequence from={...}>` to avoid discontinuities.
   */
  frame?: number;
};

export const AudioPulse: React.FC<AudioPulseProps> = ({
  src,
  size = 240,
  color = "#e8b86d",
  ringCount = 3,
  sensitivity = 1,
  frame: frameOverride,
}) => {
  // 24 bands keeps the low end resolved enough to separate a kick from the
  // body of the mix; `bass` weights the orb toward the beat rather than the
  // hats, and the compression keeps quiet passages visible without flattening
  // the transients. Shared with `audio-reactive-scale` so two components on the
  // same track pump in step.
  const {
    level: intensity,
    frame,
    fps,
  } = useAudioAmplitude({
    src,
    band: "bass",
    bandCount: 24,
    sensitivity,
    compression: 0.78,
    frame: frameOverride,
  });
  const seconds = frame / fps;
  const discScale = 0.62 + intensity * 0.38;

  return (
    <div style={{ width: size, height: size, position: "relative" }}>
      {Array.from({ length: ringCount }).map((_, index) => {
        // Rings are echoes of the disc: each one travels outward on a steady
        // clock and fades as it goes, and the bass only thickens the stroke.
        // Spacing them evenly in phase keeps the field busy without strobing.
        const travel = (seconds * 0.55 + index / Math.max(1, ringCount)) % 1;
        const scale = discScale + travel * (1 - discScale);
        const opacity = (1 - travel) * (0.55 + intensity * 0.45);
        const stroke = Math.max(1.5, size * (0.008 + intensity * 0.014));
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `${stroke}px solid ${color}`,
              opacity,
              scale,
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          backgroundColor: color,
          scale: discScale * 0.72,
        }}
      />
    </div>
  );
};
