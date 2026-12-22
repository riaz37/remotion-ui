"use client";

import { QuizQuestion } from "../../registry/bases/default/scenes/quiz-question";
import { ScenePreviewPlate } from "./scene-preview-plate";

export const QuizQuestionPreview: React.FC = () => (
  <ScenePreviewPlate direct>
    <QuizQuestion holdSeconds={4.3} />
  </ScenePreviewPlate>
);
