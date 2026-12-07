export type TrafficStat = { label: string; value: string };

export type SponsorTraffic = {
  stats: TrafficStat[];
  /** Window, source and date, shown under the numbers. */
  caption: string;
};

export type SponsorPrice = { amount: string; period: string };

/** The one slot's monthly price, shown on /sponsor. */
export const SPONSOR_PRICE: SponsorPrice = { amount: "$99", period: "month" };

/**
 * Hand-copied from Cloudflare Web Analytics (remotion-ui.pages.dev and its
 * custom domains, "Exclude bots" on). The site is a static export, so there is
 * no runtime fetch: refresh these numbers and the date by hand.
 */
const SNAPSHOT = {
  visits: 1290,
  pageviews: 6410,
  windowDays: 7,
  asOf: "Dec 7, 2026",
};

const formatCount = (n: number): string => new Intl.NumberFormat("en-US").format(n);

export function getSponsorTraffic(): SponsorTraffic {
  const { visits, pageviews, windowDays, asOf } = SNAPSHOT;
  const perVisit = visits > 0 ? Math.round(pageviews / visits) : 0;
  return {
    stats: [
      { label: "Visits", value: formatCount(visits) },
      { label: "Page views", value: formatCount(pageviews) },
      { label: "Pages per visit", value: `~${perVisit}` },
    ],
    caption: `Last ${windowDays} days to ${asOf}, from Cloudflare Web Analytics, bots excluded.`,
  };
}
