import { SPONSOR_PRICE } from "./sponsor-traffic";

const GUMROAD_STORE = "https://remotionui.gumroad.com";

export type SponsorTierId = "backer" | "supporter" | "featured";

export type SponsorTier = {
  id: SponsorTierId;
  name: string;
  price: string;
  /** Gumroad tier id: `?option=` on the product link preselects it. */
  gumroadOption: string;
  perks: readonly string[];
  /** Most sponsors the tier takes at once; unset means no cap. */
  limit?: number;
};

/** Mirrors the tiers of the Gumroad "Sponsor RemotionUI" membership. */
export const SPONSOR_TIERS: readonly SponsorTier[] = [
  {
    id: "backer",
    name: "Backer",
    price: "$10",
    gumroadOption: "kD_eq81vKvTxdmwFqutmqA==",
    perks: ["Your name on this page", "Your name in the GitHub README"],
  },
  {
    id: "supporter",
    name: "Supporter",
    price: "$49",
    gumroadOption: "HUAZT7qlenC5zrCJ_pDHdQ==",
    perks: [
      "Your logo and link on this page",
      "Your logo and link in the GitHub README",
      "A launch shoutout on X",
    ],
  },
  {
    id: "featured",
    name: "Featured",
    price: SPONSOR_PRICE.amount,
    gumroadOption: "O6rzKLS0XsHzytyb-CHIhg==",
    perks: [
      "Logo in the docs sidebar and on every component page",
      "The Sponsored by row on the homepage",
      "Tracked link with a monthly click report",
      "One RemotionUI-made video per quarter",
      "Everything in Supporter",
    ],
    limit: 1,
  },
];

/** Gumroad checkout with the tier already chosen. */
export function tierCheckoutUrl(tier: SponsorTier): string {
  return `${GUMROAD_STORE}/l/sponsor?option=${encodeURIComponent(tier.gumroadOption)}&wanted=true`;
}

/** One-off, pay what you want. */
export const SUPPORT_URL = `${GUMROAD_STORE}/l/support`;

export type Sponsor = {
  name: string;
  url: string;
  tier: SponsorTierId;
  /** Path under public/, e.g. /sponsors/acme.svg. Supporter and Featured. */
  logo?: string;
  /** One line shown beside the Featured logo. */
  tagline?: string;
};

/**
 * Current sponsors. Add one when their first Gumroad payment lands and they
 * have replied with name, logo and link; remove them when the membership ends.
 */
export const SPONSORS: readonly Sponsor[] = [];

export function featuredSponsor(
  list: readonly Sponsor[] = SPONSORS,
): Sponsor | undefined {
  return list.find((s) => s.tier === "featured");
}

const TIER_ORDER: readonly SponsorTierId[] = ["featured", "supporter", "backer"];

export type SponsorGroup = { tier: SponsorTierId; sponsors: Sponsor[] };

/** Every tier, highest first, empty ones included: the /sponsor credits. */
export function creditRoll(list: readonly Sponsor[] = SPONSORS): SponsorGroup[] {
  return TIER_ORDER.map((tier) => ({
    tier,
    sponsors: list.filter((s) => s.tier === tier),
  }));
}

/** Highest tier first; tiers with nobody in them are left out. */
export function sponsorsByTier(
  list: readonly Sponsor[] = SPONSORS,
): SponsorGroup[] {
  return creditRoll(list).filter((group) => group.sponsors.length > 0);
}

export type SponsorPlacement = "sidebar" | "component-page" | "home" | "sponsor-page";

/** Sponsor link tagged with UTM params so their analytics can count our clicks. */
export function sponsorHref(sponsor: Sponsor, placement: SponsorPlacement): string {
  const url = new URL(sponsor.url);
  url.searchParams.set("utm_source", "remotionui");
  url.searchParams.set("utm_medium", "sponsor");
  url.searchParams.set("utm_campaign", placement);
  return url.toString();
}
