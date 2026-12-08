import { HomeLayout } from "fumadocs-ui/layouts/home";
import type { Metadata } from "next";
import { EarlyAccessForm } from "@/components/early-access/early-access-form";
import { memfindNavLink } from "@/components/memfind/memfind-nav-link";
import { SiteFooter } from "@/components/site-footer";
import { SiteLogo } from "@/components/site-logo";
import { githubStarNavLink, xNavLink } from "@/lib/github-nav-link";
import { PRO_PRICE } from "@/lib/pro-offer";
import { navLinks, siteConfig } from "@/lib/site-config";

const title = "RemotionUI Pro";
const description =
  "Finished Remotion video templates: launch videos, product updates and social clips, render-checked, brand-themed from one config, with a spec and skill so Claude can build on them in one pass.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} · ${siteConfig.name}`,
    description,
    type: "website",
    url: `${siteConfig.url}/pro`,
  },
  alternates: { canonical: `${siteConfig.url}/pro` },
};

const DEMO_VIDEO = "/showcase/remotionui-launch.mp4";

const PILLARS = [
  {
    title: "Finished, not a starting point",
    body: "Each template is a full video with pacing, type and motion already decided. Swap the copy and screenshots and it still looks designed.",
  },
  {
    title: "Render-checked",
    body: "Every template is rendered and inspected frame by frame at 16:9, 9:16 and 1:1 before it ships, so what you see in Studio is what you export.",
  },
  {
    title: "Agent-ready",
    body: "Each one ships with a spec and a Claude skill, so an agent can make an on-brand variant in one pass instead of guessing at your style.",
  },
  {
    title: "One config for your brand",
    body: "Colors, fonts, logo and radius live in one file. Change it once and every template follows.",
  },
];

const PLANNED_TEMPLATES = [
  "Product launch video",
  "Feature announcement",
  "Changelog and release notes",
  "Metrics and growth story",
  "Testimonial and social proof",
  "Vertical social clips",
];

export default function ProPage() {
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
            RemotionUI Pro · in development
          </p>
          <h1 className="text-display-xl mt-4 max-w-[20ch]">
            Video templates that look designed, not generated
          </h1>
          <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-fd-muted-foreground">
            The free registry gives you the parts. Pro gives you finished
            videos built from them: launch videos, product updates and social
            clips you can brand in one file and ship the same day.
          </p>

          <figure className="mt-12 overflow-hidden rounded-sm border border-[var(--bay-border)] bg-black">
            <video
              src={DEMO_VIDEO}
              controls
              muted
              playsInline
              preload="metadata"
              className="aspect-video w-full"
            />
          </figure>
          <p className="mt-3 text-xs text-fd-muted-foreground">
            The RemotionUI launch video, made with the free components. Pro
            templates start from this level of finish.
          </p>
        </div>
      </section>

      <section className="border-b border-[var(--bay-border)] bg-[var(--bay-surface)]">
        <div className="mx-auto max-w-[1120px] px-6 py-[104px]">
          <h2 className="text-display-lg">What Pro adds</h2>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-sm border border-[var(--bay-border)] bg-[var(--bay-border)] md:grid-cols-2">
            {PILLARS.map((item) => (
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

      <section id="waitlist" className="border-b border-[var(--bay-border)]">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-6 py-[104px] md:grid-cols-2">
          <div className="rounded-sm border border-[var(--bay-border-strong)] p-8">
            <p className="text-mono-xs uppercase text-[var(--bay-phosphor)]">
              Planned templates
            </p>
            <ul className="mt-6 space-y-2 text-[0.9375rem] leading-relaxed">
              {PLANNED_TEMPLATES.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden className="text-[var(--bay-phosphor)]">
                    +
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-8 flex items-baseline gap-2">
              <span className="text-display-xl">{PRO_PRICE.early}</span>
              <span className="text-fd-muted-foreground">
                one-time, for the waitlist
              </span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-fd-muted-foreground">
              {PRO_PRICE.regular} after launch. Source code, commercial use,
              and every template added later.
            </p>
          </div>
          <div>
            <h2 className="text-display-lg">Join the waitlist</h2>
            <p className="mt-4 max-w-[46ch] text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
              Pro is not on sale yet. Leave your email and we&apos;ll send one
              message when it is, with the early price. No newsletter.
            </p>
            <EarlyAccessForm
              source="pro-waitlist"
              submitLabel="Join the waitlist"
              successCopy="You're on the list. We'll email you once, when Pro goes on sale."
              className="mt-6 max-w-lg"
            />
          </div>
        </div>
      </section>

      <SiteFooter />
    </HomeLayout>
  );
}
