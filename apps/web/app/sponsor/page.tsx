import { HomeLayout } from "fumadocs-ui/layouts/home";
import type { Metadata } from "next";
import { EarlyAccessForm } from "@/components/early-access/early-access-form";
import { memfindNavLink } from "@/components/memfind/memfind-nav-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteLogo } from "@/components/site-logo";
import { githubStarNavLink, xNavLink } from "@/lib/github-nav-link";
import { SPONSOR_PRICE, getSponsorTraffic } from "@/lib/sponsor-traffic";
import { navLinks, siteConfig } from "@/lib/site-config";

const title = "Sponsor";
const description =
  "Sponsor RemotionUI: the homepage banner, a corner card, a nav link and a slot on every component page, seen by developers building videos with React and Remotion.";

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

const OFFER = [
  {
    title: "One slot, no rotation",
    body: "Every ad spot on the site is yours: the homepage banner, the corner card, the nav link and every component page, plus the README. You are the only sponsor shown.",
  },
  {
    title: "A focused audience",
    body: "People reading install commands and prop tables for video components: React developers mid-build, not casual browsers.",
  },
  {
    title: "Monthly, cancel anytime",
    body: "Billed monthly by invoice. We send you the traffic numbers each month, and you can stop at the end of any month.",
  },
];

const INCLUDED = [
  "Homepage banner above the nav",
  "Corner card with your icon, a line and a button",
  "Link in the top nav on every page",
  "Logo, one line and a link at the foot of every component page",
  "Logo and link in the GitHub README",
  "The only sponsor on the site while you hold the slot",
  "Monthly traffic report",
];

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
        memfindNavLink,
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

      <section className="border-b border-[var(--bay-border)] bg-[var(--bay-surface)]">
        <div className="mx-auto max-w-[1120px] px-6 py-[104px]">
          <h2 className="text-display-lg">What a sponsor gets</h2>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-sm border border-[var(--bay-border)] bg-[var(--bay-border)] md:grid-cols-3">
            {OFFER.map((item) => (
              <li key={item.title} className="bg-[var(--bay-bg)] p-7">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-medium tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="book" className="border-b border-[var(--bay-border)]">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-6 py-[104px] md:grid-cols-2">
          <div className="rounded-sm border border-[var(--bay-border-strong)] p-8">
            <p className="text-mono-xs uppercase text-[var(--bay-phosphor)]">
              The sponsor slot
            </p>
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-display-xl">{SPONSOR_PRICE.amount}</span>
              <span className="text-fd-muted-foreground">
                / {SPONSOR_PRICE.period}
              </span>
            </p>
            <ul className="mt-6 space-y-2 text-[0.9375rem] leading-relaxed">
              {INCLUDED.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden className="text-[var(--bay-phosphor)]">
                    +
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-fd-muted-foreground">
              See it live: the Memfind ad (our own app) fills these spots until
              a sponsor books them.
            </p>
          </div>
          <div>
            <h2 className="text-display-lg">Book the slot</h2>
            <p className="mt-4 max-w-[46ch] text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
              Leave a work email. We&apos;ll reply within two days to confirm
              the start date and send the first invoice. The slot goes to
              whoever books first.
            </p>
            <EarlyAccessForm
              source="sponsor-inquiry"
              submitLabel="Book the slot"
              successCopy="Thanks. We'll email you within two days to confirm."
              className="mt-6 max-w-lg"
            />
          </div>
        </div>
      </section>

      <SiteFooter />
    </HomeLayout>
  );
}
