import type { Sponsor, SponsorPlacement } from "@/lib/sponsors";
import { sponsorHref } from "@/lib/sponsors";

type SponsorMarkProps = {
  sponsor: Sponsor;
  placement: SponsorPlacement;
  /** Logo height in px; the width follows the logo. */
  height?: number;
  className?: string;
};

/** A sponsor's logo (or name, when there is no logo) linking to their site. */
export function SponsorMark({
  sponsor,
  placement,
  height = 24,
  className,
}: SponsorMarkProps) {
  return (
    <a
      href={sponsorHref(sponsor, placement)}
      target="_blank"
      rel="noopener sponsored"
      className={className}
      title={sponsor.name}
    >
      {sponsor.logo ? (
        // Static export: logos are small SVG/PNG files under public/sponsors.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={sponsor.logo}
          alt={sponsor.name}
          height={height}
          style={{ height, width: "auto" }}
        />
      ) : (
        <span className="font-medium text-fd-foreground">{sponsor.name}</span>
      )}
    </a>
  );
}
