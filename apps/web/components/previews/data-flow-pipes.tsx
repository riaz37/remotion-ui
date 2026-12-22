"use client";

import { DataFlowPipes } from "../../registry/bases/default/scenes/data-flow-pipes";

/** Five payloads drain by 3.5s and `holdSeconds={4.62}` wipes the stages across frame 148 of 165. */
export const DataFlowPipesPreview: React.FC = () => (
  <DataFlowPipes stages={[{ label: "Ingest" }, { label: "Transcode" }, { label: "Caption" }, { label: "Deliver" }]} packets={5} holdSeconds={4.62} />
);
