import { describe, expect, it } from "vitest";
import { memfindAppStoreUrl } from "@/components/memfind/memfind-offer";

describe("memfindAppStoreUrl", () => {
  it("tags the sponsor-page card with its own campaign", () => {
    const url = new URL(memfindAppStoreUrl("sponsorPage"));
    expect(url.searchParams.get("ct")).toBe("rui-sponsor-page");
  });
});
