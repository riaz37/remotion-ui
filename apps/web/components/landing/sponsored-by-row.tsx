import { SponsorMark } from "@/components/sponsors/sponsor-mark";
import { featuredSponsor } from "@/lib/sponsors";

/** Homepage credit for the Featured sponsor; renders nothing while the slot is open. */
export function SponsoredByRow() {
  const sponsor = featuredSponsor();
  if (!sponsor) return null;

  return (
    <section className="border-b border-[var(--bay-border)]">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-center gap-x-6 gap-y-3 px-6 py-8">
        <p className="text-mono-xs uppercase text-fd-muted-foreground">
          Sponsored by
        </p>
        <SponsorMark sponsor={sponsor} placement="home" height={32} />
      </div>
    </section>
  );
}
