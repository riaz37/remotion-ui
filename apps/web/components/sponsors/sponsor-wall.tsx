import Link from "next/link";
import { SponsorMark } from "@/components/sponsors/sponsor-mark";
import { SPONSOR_TIERS, creditRoll, type SponsorTierId } from "@/lib/sponsors";

const LOGO_HEIGHT: Record<SponsorTierId, number> = {
  featured: 40,
  supporter: 28,
  backer: 0,
};

/** Credit role per tier, as it reads in the roll. */
const ROLE: Record<SponsorTierId, string> = {
  featured: "Featured sponsor",
  supporter: "Supporters",
  backer: "Backers",
};

/**
 * Current sponsors as film end credits: role on the left, names on the right,
 * highest tier first. Every tier is listed; an empty one shows an open slot
 * linking to the tiers, so the wall still reads as credits before anyone signs.
 */
export function SponsorWall() {
  return (
    <div className="mx-auto max-w-[760px]">
      <dl className="space-y-8">
        {creditRoll().map(({ tier, sponsors }) => {
          const height = LOGO_HEIGHT[tier];
          const tierName = SPONSOR_TIERS.find((t) => t.id === tier)?.name ?? tier;
          return (
            <div
              key={tier}
              className="grid gap-2 sm:grid-cols-[1fr_1.4fr] sm:items-baseline sm:gap-10"
            >
              <dt className="text-mono-xs uppercase text-fd-muted-foreground sm:text-right">
                {ROLE[tier]}
              </dt>
              <dd>
                {sponsors.length === 0 ? (
                  <Link
                    href="/sponsor#tiers"
                    className="text-[0.9375rem] italic text-fd-muted-foreground/70 transition-colors hover:text-fd-foreground"
                  >
                    Your name here · {tierName}
                  </Link>
                ) : (
                  <ul className="flex flex-col items-start gap-3">
                    {sponsors.map((sponsor) => (
                      <li key={sponsor.name} className="text-lg">
                        <SponsorMark
                          sponsor={height > 0 ? sponsor : { ...sponsor, logo: undefined }}
                          placement="sponsor-page"
                          height={height || undefined}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="text-mono-xs mt-14 text-center uppercase text-fd-muted-foreground/70">
        Sponsorship keeps RemotionUI free and MIT-licensed.
      </p>
    </div>
  );
}
