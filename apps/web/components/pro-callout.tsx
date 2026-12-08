import Link from "next/link";
import { PRO_PRICE } from "@/lib/pro-offer";

/**
 * Points readers of a component page at RemotionUI Pro: finished templates
 * built from the parts they are reading about. Sits above the sponsor slot.
 */
export function ProCallout() {
  return (
    <aside className="not-prose mt-12 flex flex-col gap-3 rounded-sm border border-[var(--bay-border-strong)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-mono-xs uppercase text-[var(--bay-phosphor)]">
          RemotionUI Pro
        </p>
        <p className="mt-1 text-sm text-fd-foreground">
          Want a finished video, not parts? Brand-ready launch and product
          templates, {PRO_PRICE.early} early.
        </p>
      </div>
      <Link
        href="/pro"
        className="inline-flex w-fit shrink-0 items-center rounded-sm border border-[var(--bay-border-strong)] px-3 py-1.5 text-sm transition-colors hover:border-[var(--bay-phosphor)]"
      >
        Join the waitlist
      </Link>
    </aside>
  );
}
