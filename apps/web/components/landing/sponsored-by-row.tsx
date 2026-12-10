import Link from "next/link";
import { SponsorMark } from "@/components/sponsors/sponsor-mark";
import { featuredSponsor } from "@/lib/sponsors";

/**
 * Homepage credit for the Featured sponsor. While the slot is open it shows an
 * empty "Your logo here" slot instead, so the row reads as an offer, not a gap.
 * Kept quieter than the Memfind banner: muted type, no fill.
 */
export function SponsoredByRow() {
  const sponsor = featuredSponsor();

  return (
    <section
      aria-label="Sponsors"
      className="border-b border-[var(--bay-border)]"
    >
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-center gap-x-6 gap-y-3 px-6 py-7">
        <p className="text-mono-xs uppercase text-fd-muted-foreground">
          Sponsored by
        </p>
        {sponsor ? (
          <SponsorMark sponsor={sponsor} placement="home" height={32} />
        ) : (
          <Link
            href="/sponsor#tiers"
            className="flex h-10 min-w-44 items-center justify-center rounded-sm border border-dashed border-[var(--bay-border-strong)] px-5 text-sm text-fd-muted-foreground transition-colors hover:border-[var(--bay-phosphor)] hover:text-fd-foreground"
          >
            Your logo here
          </Link>
        )}
        <Link
          href="/sponsor"
          className="text-sm text-fd-muted-foreground underline decoration-fd-muted-foreground/40 underline-offset-4 transition-colors hover:text-fd-foreground hover:decoration-[var(--bay-phosphor)]"
        >
          Sponsor RemotionUI
        </Link>
      </div>
    </section>
  );
}
