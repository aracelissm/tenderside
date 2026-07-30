"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

/**
 * Super-minimal waitlist nav: mark + wordmark + secondary CTA.
 * Mobile: shorter bar, smaller type, outline button so it doesn't
 * compete with the hero primary CTA. Desktop height stays ~76px.
 */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-50 h-14 transition-all duration-base ease-standard sm:h-16 lg:h-[76px]"
      style={{
        background: scrolled ? "rgba(31,29,27,0.9)" : "rgba(31,29,27,0.4)",
        backdropFilter: "blur(14px)",
        borderBottom: scrolled
          ? "1px solid var(--border-subtle)"
          : "1px solid transparent",
      }}
    >
      <nav
        className="container-nx flex h-full items-center justify-between gap-3 sm:gap-6"
        aria-label="Primary"
      >
        <Link
          href="/"
          className="flex min-w-0 shrink items-center gap-2 sm:gap-3"
          aria-label="Tenderside home"
        >
          <Image
            src="/brand/tenderside-mark.webp"
            alt=""
            width={320}
            height={299}
            priority
            className="h-7 w-auto sm:h-[34px]"
          />
          <span
            className="truncate text-[15px] tracking-[0.12em] sm:text-[24px] sm:tracking-[0.14em]"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--brand-gold)",
              lineHeight: 1,
            }}
          >
            TENDERSIDE
          </span>
        </Link>

        {/* Secondary so the hero form owns the primary gold CTA */}
        <Button
          href="#join"
          size="sm"
          variant="secondary"
          className="shrink-0 !px-3 text-[12px] sm:!px-[18px] sm:text-[var(--fs-small)]"
        >
          <span className="sm:hidden">Join</span>
          <span className="hidden sm:inline">Join the early list</span>
        </Button>
      </nav>
    </header>
  );
}
