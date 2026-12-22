"use client";

import { CalendarMonthFill } from "../../registry/bases/default/scenes/calendar-month-fill";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * The sweep reaches an event every 0.32s from 0.95s, so frame 18 catches the
 * grid arriving, frame 60 (2.0s) the sweep mid-month with a name in the
 * header, and `holdSeconds={3.27}` puts frame 108 mid-wipe.
 */
export const CalendarMonthFillPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <CalendarMonthFill holdSeconds={3.27} />
  </ScenePreviewPlate>
);
