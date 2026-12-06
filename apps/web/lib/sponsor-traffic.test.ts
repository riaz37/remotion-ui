import { describe, expect, it } from "vitest";
import { SPONSOR_PRICE, getSponsorTraffic } from "./sponsor-traffic";

describe("getSponsorTraffic", () => {
  it("reports the Cloudflare snapshot with bots excluded", () => {
    const traffic = getSponsorTraffic();
    expect(traffic.stats).toEqual([
      { label: "Visits", value: "1,290" },
      { label: "Page views", value: "6,410" },
      { label: "Pages per visit", value: "~5" },
    ]);
  });

  it("names the source, window and date so sponsors can judge the numbers", () => {
    const { caption } = getSponsorTraffic();
    expect(caption).toContain("Last 7 days");
    expect(caption).toContain("Cloudflare Web Analytics");
    expect(caption).toContain("bots excluded");
    expect(caption).toContain("Dec 7, 2026");
    expect(caption).not.toContain("Vercel");
  });
});

describe("SPONSOR_PRICE", () => {
  it("is a monthly price in US dollars", () => {
    expect(SPONSOR_PRICE).toEqual({ amount: "$99", period: "month" });
  });
});
