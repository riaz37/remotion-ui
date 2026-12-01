"use client";

import { useEffect, useState } from "react";
import { memfindOffer } from "@/components/memfind/memfind-offer";

const MEMFIND_KEY = "remotionui:memfind-banner-2026-11";

/**
 * Code swap with Capso (Dec 2026): Capso shares the Memfind code CAPSO5 with its users,
 * and this banner features Capso for a week. After `until` it falls back to Memfind by itself.
 */
const capsoPromo = {
  storageKey: "remotionui:capso-banner-2026-12",
  until: Date.parse("2026-12-08T00:00:00Z"),
  href: "https://github.com/lzhgus/Capso",
} as const;

function capsoActive(): boolean {
  return Date.now() < capsoPromo.until;
}

/**
 * Sits above the nav on the homepage only. Dismissal persists in
 * localStorage. Deliberately not fumadocs' `Banner`: its FOUC-prevention
 * `<script>` triggers a dev warning, and this banner doesn't shift layout.
 */
export function MemfindBanner() {
  const [open, setOpen] = useState(false);
  const [capso, setCapso] = useState(false);
  const storageKey = capso ? capsoPromo.storageKey : MEMFIND_KEY;

  useEffect(() => {
    const showCapso = capsoActive();
    setCapso(showCapso);
    const key = showCapso ? capsoPromo.storageKey : MEMFIND_KEY;
    try {
      if (window.localStorage.getItem(key) !== "dismissed") {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, []);

  if (!open) return null;

  return (
    <div className="relative flex items-center justify-center gap-2 bg-fd-secondary px-10 py-2.5 text-center text-sm">
      {capso ? <CapsoLink /> : <MemfindLink />}
      <DismissButton
        onDismiss={() => {
          setOpen(false);
          try {
            window.localStorage.setItem(storageKey, "dismissed");
          } catch {
            /* Private mode. The banner may reappear next visit; acceptable. */
          }
        }}
      />
    </div>
  );
}

const pill =
  "text-mono-xs rounded-full border border-[var(--bay-phosphor)]/45 px-2 py-0.5 uppercase text-[var(--bay-phosphor)] transition-colors group-hover:border-[var(--bay-phosphor)]";
const cta =
  "underline decoration-fd-muted-foreground/40 underline-offset-4 transition-colors group-hover:decoration-fd-foreground";

function CapsoLink() {
  return (
    <a
      href={capsoPromo.href}
      target="_blank"
      rel="noopener"
      className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
    >
      <span className={pill}>Friends</span>
      <span>
        Capso: a free, open-source screenshot and screen recording app for Mac.
      </span>
      <span className={cta}>See it on GitHub →</span>
    </a>
  );
}

function MemfindLink() {
  return (
    <a
      href={memfindOffer.redeemUrl}
      target="_blank"
      rel="noopener"
      className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
    >
      <span className="text-mono-xs rounded-full border border-[var(--bay-phosphor)]/45 px-2 py-0.5 uppercase text-[var(--bay-phosphor)] transition-colors group-hover:border-[var(--bay-phosphor)]">
        From us
      </span>
      <span>
        {memfindOffer.name}: search your phone in your own words.{" "}
        {memfindOffer.price} for RemotionUI users with code{" "}
        <code className="font-mono">{memfindOffer.code}</code>
      </span>
      <span className="underline decoration-fd-muted-foreground/40 underline-offset-4 transition-colors group-hover:decoration-fd-foreground">
        Redeem →
      </span>
    </a>
  );
}

function DismissButton({ onDismiss }: { onDismiss: () => void }) {
  return (
    <button
      type="button"
      aria-label="Dismiss"
      onClick={onDismiss}
      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm px-1.5 py-1 text-fd-muted-foreground/60 transition-colors hover:text-fd-foreground"
    >
      ✕
    </button>
  );
}
