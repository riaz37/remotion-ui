"use client";

import { CodeAccordion } from "../../registry/bases/default/scenes/code-accordion";

/** Three steps open by 3.6s; `holdSeconds={5.98}` wipes them across frame 189 of 210. */
export const CodeAccordionPreview: React.FC = () => <CodeAccordion holdSeconds={5.98} />;
