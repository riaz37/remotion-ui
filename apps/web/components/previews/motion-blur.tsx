"use client";

import { useFrame30 } from "./clock-30";
import { loadFont } from "@remotion/google-fonts/Inter";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { MotionBlur } from "../../registry/bases/default/primitives/motion-blur";

const { fontFamily } = loadFont("normal", { weights: ["700"], subsets: ["latin"] });

const PERIOD = 60;
const WHIP = Easing.bezier(0.8, 0, 0.2, 1);

/** Whips across and back, so the smear is easy to compare with the holds. */
const Shot: React.FC = () => {
  const frame = useFrame30();
  const local = frame % PERIOD;
  const travel = interpolate(local, [4, 24, 34, 54], [0, 1, 1, 0], {
    easing: WHIP,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 80px" }}>
      <div
        style={{
          alignSelf: "flex-start",
          color: "#f2f0ea",
          fontFamily,
          fontSize: 84,
          fontWeight: 700,
          letterSpacing: "-0.04em",
          translate: `${travel * 420}px 0`,
        }}
      >
        Moving
      </div>
    </AbsoluteFill>
  );
};

export const MotionBlurPreview: React.FC = () => (
  <MotionBlur background="#0b0b0a">
    <Shot />
  </MotionBlur>
);
