"use client";

import Image from "next/image";
import Link from "next/link";

type AppHeaderProps = {
  right?: React.ReactNode;
  solid?: boolean;
};

/**
 * Product chrome for MVP flows (login, create, manual, share).
 * Matches website-header-variants solid header pattern.
 */
export function AppHeader({ right, solid = true }: AppHeaderProps) {
  return (
    <header
      className="sticky top-0 z-50 h-14 sm:h-16 lg:h-[72px]"
      style={{
        background: solid ? "rgba(11,11,13,0.92)" : "rgba(11,11,13,0.4)",
        backdropFilter: "blur(14px)",
        borderBottom: solid
          ? "1px solid var(--border-subtle)"
          : "1px solid transparent",
      }}
    >
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 sm:gap-3"
          aria-label="Tenderside home"
        >
          <Image
            src="/brand/tenderside-mark.webp"
            alt=""
            width={320}
            height={299}
            priority
            className="h-7 w-auto sm:h-8"
          />
          <div className="min-w-0">
            <div
              className="truncate text-[15px] tracking-[0.12em] sm:text-[20px] sm:tracking-[0.14em]"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--brand-gold)",
                lineHeight: 1,
              }}
            >
              TENDERSIDE
            </div>
            <div
              className="hidden text-[9px] uppercase tracking-[0.18em] sm:block"
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--text-tertiary)",
                marginTop: 3,
              }}
            >
              The Human Manual
            </div>
          </div>
        </Link>
        {right ? <div className="flex shrink-0 items-center gap-3">{right}</div> : null}
      </div>
    </header>
  );
}
