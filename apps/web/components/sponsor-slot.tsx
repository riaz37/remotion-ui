import Link from "next/link";
import { SponsorMark } from "@/components/sponsors/sponsor-mark";
import { featuredSponsor } from "@/lib/sponsors";
import { SPONSOR_PRICE } from "@/lib/sponsor-traffic";

/**
 * The Featured sponsor at the foot of every component page: the pages that
 * carry most of the site's views. Shows the open slot until someone holds
 * the Featured tier in lib/sponsors.ts.
 */
export function SponsorSlot() {
  const sponsor = featuredSponsor();

  if (sponsor) {
    return (
      <aside className="not-prose mt-12 flex flex-col gap-3 rounded-sm border border-[var(--bay-border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <p className="text-mono-xs uppercase text-fd-muted-foreground">
            Sponsored by
          </p>
          <SponsorMark sponsor={sponsor} placement="component-page" height={28} />
          {sponsor.tagline ? (
            <p className="text-sm text-fd-muted-foreground">{sponsor.tagline}</p>
          ) : null}
        </div>
        <Link
          href="/sponsor"
          className="w-fit shrink-0 text-xs text-fd-muted-foreground underline decoration-fd-muted-foreground/40 underline-offset-4 hover:text-fd-foreground"
        >
          Sponsor RemotionUI
        </Link>
      </aside>
    );
  }

  return (
    <aside className="not-prose mt-12 flex flex-col gap-3 rounded-sm border border-dashed border-[var(--bay-border-strong)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-mono-xs uppercase text-fd-muted-foreground">
          Featured sponsor slot open
        </p>
        <p className="mt-1 text-sm text-fd-foreground">
          Your logo here, on every component page. {SPONSOR_PRICE.amount}/
          {SPONSOR_PRICE.period}.
        </p>
      </div>
      <Link
        href="/sponsor#tiers"
        className="inline-flex w-fit shrink-0 items-center rounded-sm border border-[var(--bay-border-strong)] px-3 py-1.5 text-sm transition-colors hover:border-[var(--bay-phosphor)]"
      >
        Sponsor RemotionUI
      </Link>
    </aside>
  );
}
