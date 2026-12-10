import Link from "next/link";
import {
  memfindAppStoreUrl,
  memfindOffer,
} from "@/components/memfind/memfind-offer";
import { SUPPORT_URL } from "@/lib/sponsors";

type SupportOption = {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  external: boolean;
};

const OPTIONS: readonly SupportOption[] = [
  {
    eyebrow: "Coming soon",
    title: "RemotionUI Pro",
    body: "Finished video templates built on the free library. Not on sale yet: join the waitlist to hear first.",
    cta: "Join the waitlist",
    href: "/pro",
    external: false,
  },
  {
    eyebrow: memfindOffer.label,
    title: `${memfindOffer.name} for iPhone, iPad & Mac`,
    body: memfindOffer.definition,
    cta: "View on the App Store",
    href: memfindAppStoreUrl("sponsorPage"),
    external: true,
  },
  {
    eyebrow: "One time",
    title: "Give once",
    body: "No membership, no credit. Pay what you want, from $1.",
    cta: "Support on Gumroad",
    href: SUPPORT_URL,
    external: true,
  },
];

const linkClass =
  "mt-5 inline-block text-sm text-fd-foreground underline decoration-fd-muted-foreground/40 underline-offset-4 transition-colors hover:decoration-[var(--bay-phosphor)]";

/** Quieter than the tiers: no fills, no buttons, one text link each. */
export function OtherSupport() {
  return (
    <ul className="grid gap-8 md:grid-cols-3">
      {OPTIONS.map((option) => (
        <li
          key={option.title}
          className="flex flex-col border-t border-[var(--bay-border-strong)] pt-5"
        >
          <p className="text-mono-xs uppercase text-fd-muted-foreground">
            {option.eyebrow}
          </p>
          <h3 className="mt-3 text-base font-medium tracking-tight">
            {option.title}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-fd-muted-foreground">
            {option.body}
          </p>
          {option.external ? (
            <a href={option.href} target="_blank" rel="noopener" className={linkClass}>
              {option.cta} →
            </a>
          ) : (
            <Link href={option.href} className={linkClass}>
              {option.cta} →
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
