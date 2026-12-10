import { describe, expect, it } from "vitest";
import { SPONSOR_PRICE } from "./sponsor-traffic";
import {
  SPONSOR_TIERS,
  SUPPORT_URL,
  creditRoll,
  featuredSponsor,
  sponsorHref,
  sponsorsByTier,
  tierCheckoutUrl,
  type Sponsor,
} from "./sponsors";

const acme: Sponsor = {
  name: "Acme",
  url: "https://acme.dev/",
  tier: "featured",
  logo: "/sponsors/acme.svg",
  tagline: "Ship faster",
};
const bob: Sponsor = { name: "Bob", url: "https://bob.dev", tier: "backer" };
const sue: Sponsor = { name: "Sue", url: "https://sue.dev", tier: "supporter" };

describe("SPONSOR_TIERS", () => {
  it("lists Backer, Supporter and Featured in price order", () => {
    expect(SPONSOR_TIERS.map((t) => [t.id, t.price])).toEqual([
      ["backer", "$10"],
      ["supporter", "$49"],
      ["featured", SPONSOR_PRICE.amount],
    ]);
  });

  it("caps Featured at one sponsor", () => {
    const featured = SPONSOR_TIERS.find((t) => t.id === "featured");
    expect(featured?.limit).toBe(1);
  });
});

describe("tierCheckoutUrl", () => {
  it("preselects the tier and opens Gumroad checkout", () => {
    const supporter = SPONSOR_TIERS.find((t) => t.id === "supporter")!;
    expect(tierCheckoutUrl(supporter)).toBe(
      "https://remotionui.gumroad.com/l/sponsor?option=HUAZT7qlenC5zrCJ_pDHdQ%3D%3D&wanted=true",
    );
  });
});

describe("SUPPORT_URL", () => {
  it("points at the one-off pay-what-you-want product", () => {
    expect(SUPPORT_URL).toBe("https://remotionui.gumroad.com/l/support");
  });
});

describe("featuredSponsor", () => {
  it("returns undefined while the slot is open", () => {
    expect(featuredSponsor([bob, sue])).toBeUndefined();
  });

  it("returns the featured sponsor once one signs", () => {
    expect(featuredSponsor([bob, acme, sue])).toBe(acme);
  });
});

describe("sponsorsByTier", () => {
  it("groups sponsors highest tier first and drops empty tiers", () => {
    expect(sponsorsByTier([bob, acme, sue])).toEqual([
      { tier: "featured", sponsors: [acme] },
      { tier: "supporter", sponsors: [sue] },
      { tier: "backer", sponsors: [bob] },
    ]);
    expect(sponsorsByTier([])).toEqual([]);
  });
});

describe("sponsorHref", () => {
  it("tags the link with the placement so clicks can be counted", () => {
    const href = new URL(sponsorHref(acme, "sidebar"));
    expect(href.origin + href.pathname).toBe("https://acme.dev/");
    expect(href.searchParams.get("utm_source")).toBe("remotionui");
    expect(href.searchParams.get("utm_medium")).toBe("sponsor");
    expect(href.searchParams.get("utm_campaign")).toBe("sidebar");
  });

  it("keeps query params the sponsor already uses", () => {
    const href = new URL(sponsorHref({ ...acme, url: "https://acme.dev/?ref=x" }, "home"));
    expect(href.searchParams.get("ref")).toBe("x");
  });
});

describe("creditRoll", () => {
  it("lists every tier highest first, empty ones included", () => {
    expect(creditRoll([sue])).toEqual([
      { tier: "featured", sponsors: [] },
      { tier: "supporter", sponsors: [sue] },
      { tier: "backer", sponsors: [] },
    ]);
  });
});
