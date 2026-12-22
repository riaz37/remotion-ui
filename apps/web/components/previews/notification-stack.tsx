"use client";

import { AbsoluteFill, Img } from "remotion";
import { NotificationStack } from "../../registry/bases/default/scenes/notification-stack";
import { DEMO_PHOTO_SRC } from "@/lib/demo-assets";

/**
 * No exit is scheduled: arrivals and dismissals overlap for the whole window
 * and every toast's colour is draining, so frames 18 / 60 / 108 differ even
 * when nothing is entering or leaving.
 */
export const NotificationStackPreview: React.FC = () => (
  <AbsoluteFill>
    <Img src={DEMO_PHOTO_SRC} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <NotificationStack />
  </AbsoluteFill>
);
