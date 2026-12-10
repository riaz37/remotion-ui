import { SponsorMark } from "@/components/sponsors/sponsor-mark";
import { SPONSOR_TIERS, sponsorsByTier } from "@/lib/sponsors";

const LOGO_HEIGHT = { featured: 40, supporter: 28, backer: 0 } as const;

/** Current sponsors, highest tier first. Backers are listed by name. */
export function SponsorWall() {
  const groups = sponsorsByTier();

  if (groups.length === 0) {
    return (
      <p className="rounded-sm border border-dashed border-[var(--bay-border-strong)] px-6 py-10 text-center text-[0.9375rem] text-fd-muted-foreground">
        No sponsors yet. Yours could be the first name here.
      </p>
    );
  }

  return (
    <div className="space-y-10">
      {groups.map(({ tier, sponsors }) => {
        const name = SPONSOR_TIERS.find((t) => t.id === tier)?.name ?? tier;
        const height = LOGO_HEIGHT[tier];
        return (
          <div key={tier}>
            <h3 className="text-mono-xs uppercase text-fd-muted-foreground">
              {name}
            </h3>
            <ul className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
              {sponsors.map((sponsor) => (
                <li key={sponsor.name}>
                  <SponsorMark
                    sponsor={height > 0 ? sponsor : { ...sponsor, logo: undefined }}
                    placement="sponsor-page"
                    height={height || undefined}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
