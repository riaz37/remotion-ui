"use client";

import { FormFillSequence } from "../../registry/bases/default/scenes/form-fill-sequence";

/** At 28 characters a second the button fills by 3.2s; `holdSeconds={3.27}` wipes the form across frame 108 of 120. */
export const FormFillSequencePreview: React.FC = () => <FormFillSequence charsPerSecond={28} holdSeconds={3.27} />;
