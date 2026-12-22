"use client";

import { DeviceMockupZoom } from "../../registry/bases/default/scenes/device-mockup-zoom";

/** Pulls back by 1.6s; `holdSeconds={2.38}` pushes back in across frame 81 of 90. */
export const DeviceMockupZoomPreview: React.FC = () => <DeviceMockupZoom device="laptop" title="Ship faster" holdSeconds={2.38} />;
