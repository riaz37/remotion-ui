"use client";

import { TerminalSimulator } from "../../registry/bases/default/scenes/terminal-simulator";

/** The summary lands by 3.9s; `holdSeconds={5.07}` wipes it across frame 162 of 180. */
export const TerminalSimulatorPreview: React.FC = () => <TerminalSimulator holdSeconds={5.07} />;
