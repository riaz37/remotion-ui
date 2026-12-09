"use client";

import { interpolate, useCurrentFrame } from "remotion";
import { useBeatGrid } from "../../registry/bases/default/hooks/use-beat-grid";
import { SfxCues, type SfxCue } from "../../registry/bases/default/primitives/sfx-cues";
import { PREVIEW_MONO_FONT, PREVIEW_UI_FONT, PreviewFrame } from "./preview-frame";

/**
 * Sound is invisible, so the preview draws the cue sheet: two bars at 120 BPM
 * (the whole 120-frame window), a playhead, and one chip per cue that fires as
 * the playhead crosses it. The chips are placed by the same `grid.at()` frames
 * the `<SfxCues>` audio uses, so what lights up is exactly what you hear with
 * the sound on. Audio comes from the @remotion/sfx CDN (all four are CC0).
 */
const BPM = 120;
const TRACK_WIDTH = 760;
const ACCENT = "#e8b86d";
const RULE = "rgba(250,250,250,0.16)";
const FAINT = "rgba(250,250,250,0.42)";

type DemoCue = { label: string; bar: number; beat: number; file: string };

const DEMO: DemoCue[] = [
  { label: "whoosh", bar: 1, beat: 0, file: "whoosh" },
  { label: "click", bar: 1, beat: 2, file: "mouse-click" },
  { label: "whip", bar: 2, beat: 0, file: "whip" },
  { label: "switch", bar: 2, beat: 2.5, file: "switch" },
];

export const SfxCuesPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const { grid, bar, beat, pulse } = useBeatGrid({ bpm: BPM });
  const total = grid.bars(2);
  const x = (f: number) => (f / total) * TRACK_WIDTH;

  const cues: SfxCue[] = DEMO.map((c) => ({
    src: `https://remotion.media/${c.file}.wav`,
    at: grid.at(c.bar, c.beat),
    volume: 0.6,
    name: c.label,
  }));

  return (
    <PreviewFrame lane="signals" padding={72}>
      <SfxCues cues={cues} />
      <div style={{ display: "flex", flexDirection: "column", gap: 28, width: TRACK_WIDTH }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: PREVIEW_MONO_FONT,
            fontSize: 24,
            color: FAINT,
          }}
        >
          <span>{BPM} BPM · 4/4</span>
          <span style={{ color: "#ececec" }}>
            bar {Math.max(bar, 1)} · beat {beat + 1}
          </span>
        </div>

        <div style={{ position: "relative", height: 150 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x(grid.beats(i)),
                top: 0,
                bottom: 0,
                width: i % 4 === 0 ? 3 : 1,
                background: i % 4 === 0 ? FAINT : RULE,
              }}
            />
          ))}

          {cues.map((cue, i) => {
            const since = frame - cue.at;
            const hit = interpolate(since, [0, 2, 14], [0, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const played = since >= 0;
            return (
              <div
                key={cue.name}
                style={{
                  position: "absolute",
                  left: x(cue.at),
                  top: i % 2 === 0 ? 18 : 82,
                  transform: `translateX(-2px) scale(${1 + hit * 0.18})`,
                  transformOrigin: "left center",
                  padding: "10px 18px",
                  borderRadius: 999,
                  fontFamily: PREVIEW_UI_FONT,
                  fontSize: 24,
                  fontWeight: 600,
                  color: played ? "#0b0b10" : "#ececec",
                  background: played ? ACCENT : "rgba(250,250,250,0.08)",
                  boxShadow: `0 0 ${hit * 40}px ${hit * 6}px rgba(232,184,109,${hit * 0.6})`,
                  whiteSpace: "nowrap",
                  zIndex: 1,
                }}
              >
                {cue.name}
              </div>
            );
          })}

          <div
            style={{
              position: "absolute",
              left: x(frame),
              top: -8,
              bottom: -8,
              width: 3,
              background: "#ececec",
              boxShadow: `0 0 ${8 + pulse * 18}px rgba(255,255,255,${0.3 + pulse * 0.5})`,
            }}
          />
        </div>
      </div>
    </PreviewFrame>
  );
};
