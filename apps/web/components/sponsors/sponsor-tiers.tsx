import {
  SPONSOR_TIERS,
  SPONSORS,
  tierCheckoutUrl,
  type SponsorTier,
} from "@/lib/sponsors";

function isFull(tier: SponsorTier): boolean {
  if (tier.limit === undefined) return false;
  return SPONSORS.filter((s) => s.tier === tier.id).length >= tier.limit;
}

/** The three Gumroad membership tiers, each with a checkout link that preselects it. */
export function SponsorTiers() {
  return (
    <ul className="grid gap-px overflow-hidden rounded-sm border border-[var(--bay-border)] bg-[var(--bay-border)] md:grid-cols-3">
      {SPONSOR_TIERS.map((tier) => {
        const featured = tier.id === "featured";
        const full = isFull(tier);
        return (
          <li
            key={tier.id}
            className={`flex flex-col p-7 ${featured ? "bg-[var(--bay-surface-raised)]" : "bg-[var(--bay-bg)]"}`}
          >
            <p className="text-mono-xs uppercase text-[var(--bay-phosphor)]">
              {tier.name}
              {tier.limit === 1 ? " · one slot" : null}
            </p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-display-lg">{tier.price}</span>
              <span className="text-fd-muted-foreground">/ month</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2 text-[0.9375rem] leading-relaxed">
              {tier.perks.map((perk) => (
                <li key={perk} className="flex gap-2">
                  <span aria-hidden className="text-[var(--bay-phosphor)]">
                    +
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            {full ? (
              <p className="mt-8 rounded-sm border border-dashed border-[var(--bay-border-strong)] px-4 py-2.5 text-center text-sm text-fd-muted-foreground">
                Taken. Email below to be next.
              </p>
            ) : (
              <a
                href={tierCheckoutUrl(tier)}
                className={`mt-8 inline-flex items-center justify-center rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
                  featured
                    ? "bg-[var(--bay-phosphor)] text-[var(--bay-bg)] hover:opacity-90"
                    : "border border-[var(--bay-border-strong)] hover:border-[var(--bay-phosphor)]"
                }`}
              >
                {featured ? "Take the Featured slot" : `Become a ${tier.name}`}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
