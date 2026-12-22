"use client";

import { CodeDiffWipe } from "../../registry/bases/default/scenes/code-diff-wipe";

/** The patch lands by 2.7s; `holdSeconds={3.73}` wipes it across frame 121 of 135. */
export const CodeDiffWipePreview: React.FC = () => <CodeDiffWipe holdSeconds={3.73} />;
