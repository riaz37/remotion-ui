import { HomeLayout } from "fumadocs-ui/layouts/home";
import type { Metadata } from "next";
import { EarlyAccessForm } from "@/components/early-access/early-access-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteLogo } from "@/components/site-logo";
import { OtherSupport } from "@/components/sponsors/other-support";
import { SponsorTiers } from "@/components/sponsors/sponsor-tiers";
import { SponsorWall } from "@/components/sponsors/sponsor-wall";
import { githubStarNavLink, xNavLink } from "@/lib/github-nav-link";
import { getSponsorTraffic } from "@/lib/sponsor-traffic";
import { navLinks, siteConfig } from "@/lib/site-config";

const title = "Sponsor";
const description =
  "Sponsor RemotionUI from $10 a month: your name or logo on the site and in the README, or the one Featured slot on every component page.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} · ${siteConfig.name}`,
    description,
    type: "website",
    url: `${siteConfig.url}/sponsor`,
  },
  alternates: { canonical: `${siteConfig.url}/sponsor` },
};

export default function SponsorPage() {
  const traffic = getSponsorTraffic();

  return (
    <HomeLayout
      nav={{ title: <SiteLogo />, url: "/" }}
      links={[
        ...navLinks.map((link) => ({
          text: link.text,
          url: link.url,
          active: link.active,
        })),
        xNavLink,
        githubStarNavLink,
      ]}
      className="flex flex-1 flex-col"
    >
      <section className="border-b border-[var(--bay-border)]">
        <div className="mx-auto max-w-[1120px] px-6 py-[112px]">
          <p className="text-mono-xs uppercase text-[var(--bay-phosphor)]">
            Sponsor RemotionUI
          </p>
          <h1 className="text-display-xl mt-4 max-w-[18ch]">
            Reach developers who make video with code
          </h1>
          <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-fd-muted-foreground">
            RemotionUI is a free, MIT-licensed registry of Remotion components.
            Sponsorship keeps it free and keeps new components shipping.
          </p>

          <dl className="mt-12 grid max-w-[720px] gap-px overflow-hidden rounded-sm border border-[var(--bay-border)] bg-[var(--bay-border)] sm:grid-cols-3">
            {traffic.stats.map((stat) => (
              <div key={stat.label} className="bg-[var(--bay-bg)] p-6">
                <dt className="text-mono-xs uppercase text-fd-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="text-display-lg mt-2">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-fd-muted-foreground">
            {traffic.caption}
          </p>
        </div>
      </section>

      <section
        id="tiers"
        className="scroll-mt-20 border-b border-[var(--bay-border)] bg-[var(--bay-surface)]"
      >
        <div className="mx-auto max-w-[1120px] px-6 py-[104px]">
          <h2 className="text-display-lg">Pick a tier</h2>
          <p className="mt-4 max-w-[60ch] text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
            Monthly through Gumroad, cancel any month. Payments are not
            refunded; your credit stays up until the month you paid for ends.
            After you pay, reply to the receipt email with your name, logo and
            link; credits go live within two days.
          </p>
          <div className="mt-10">
            <SponsorTiers />
          </div>
        </div>
      </section>

      <section id="other-ways" className="border-b border-[var(--bay-border)]">
        <div className="mx-auto max-w-[1120px] px-6 py-[88px]">
          <h2 className="text-mono-xs uppercase text-fd-muted-foreground">
            Other ways to support
          </h2>
          <div className="mt-8">
            <OtherSupport />
          </div>
        </div>
      </section>

      <section
        id="sponsors"
        className="border-b border-[var(--bay-border)] bg-[var(--bay-surface)]"
      >
        <div className="mx-auto max-w-[1120px] px-6 py-[104px]">
          <h2 className="text-display-lg text-center">Current sponsors</h2>
          <div className="mt-10">
            <SponsorWall />
          </div>
        </div>
      </section>

      <section
        id="invoice"
        className="border-b border-[var(--bay-border)]"
      >
        <div className="mx-auto grid max-w-[1120px] gap-12 px-6 py-[104px] md:grid-cols-2">
          <div>
            <h2 className="text-display-lg">Paying by invoice?</h2>
            <p className="mt-4 max-w-[46ch] text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
              Companies that need an invoice instead of a card checkout, or
              want to be next in line for the Featured slot: leave a work email
              and we&apos;ll reply within two days.
            </p>
          </div>
          <EarlyAccessForm
            source="sponsor-inquiry"
            submitLabel="Get in touch"
            successCopy="Thanks. We'll email you within two days."
            className="max-w-lg md:self-end"
          />
        </div>
      </section>

      <SiteFooter />
    </HomeLayout>
  );
}
