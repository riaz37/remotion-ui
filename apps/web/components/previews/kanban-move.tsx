"use client";

import { KanbanMove } from "../../registry/bases/default/scenes/kanban-move";
import { ScenePreviewPlate } from "./scene-preview-plate";

/**
 * Cards deal in through 0.7s, then moves fire at 0.95s and 1.72s: frame 18
 * catches the deal, frame 60 (2.0s) the second card changing colour as it
 * crosses, and `holdSeconds={3.27}` puts frame 108 mid-drop.
 */
export const KanbanMovePreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <KanbanMove holdSeconds={3.27} />
  </ScenePreviewPlate>
);
