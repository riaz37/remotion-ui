/**
 * One source for the Memfind cross-promo. Memfind is our own app, so the banner,
 * corner card and footer link are first-party promo, not ads. They make the
 * same offer, so the code, price and links live here.
 *
 * The code is a custom App Store offer code created in App Store Connect for
 * the `com.memfind.app.unlock` in-app purchase. If it is retired there, take
 * the promo down here too, or visitors get an invalid-code error.
 */
const APP_STORE_ID = "6825525742";

export const OFFER_CODE = "REMOTIONUI5";

/** App Store campaign tag (`ct`) per placement, so sales split by spot. */
export const MEMFIND_PLACEMENTS = {
  banner: "rui-banner",
  corner: "rui-corner",
  footer: "rui-footer",
  sponsorPage: "rui-sponsor-page",
} as const;

export type MemfindPlacement = keyof typeof MEMFIND_PLACEMENTS;

/** App Store product page, tagged with the placement's campaign. */
export function memfindAppStoreUrl(placement: MemfindPlacement): string {
  return `https://apps.apple.com/app/id${APP_STORE_ID}?pt=129597670&ct=${MEMFIND_PLACEMENTS[placement]}&mt=8`;
}

/**
 * Redeem sheet with the code pre-filled, tagged with the placement's campaign.
 * App Store Connect may not attribute redeem-sheet traffic to `ct`; per-code
 * redemption counts are the reliable split.
 */
export function memfindRedeemUrl(placement: MemfindPlacement): string {
  return `https://apps.apple.com/redeem?ctx=offercodes&id=${APP_STORE_ID}&code=${OFFER_CODE}&ct=${MEMFIND_PLACEMENTS[placement]}`;
}

export const memfindOffer = {
  name: "Memfind",
  code: OFFER_CODE,
  price: "$4.99",
  regularPrice: "$14.99",
  definition:
    "Search your photos, screenshots, videos and PDFs in your own words. Everything stays on your device.",
  siteUrl: "https://getmemfind.com/?ref=remotionui",
  /** Shown where an ad label would be: Memfind is ours. */
  label: "From the makers of RemotionUI",
  iconSrc: "/memfind/icon.png",
} as const;
