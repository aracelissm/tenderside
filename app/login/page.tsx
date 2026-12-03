"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/mvp/AppHeader";
import { MagicLinkForm } from "@/components/MagicLinkForm";

/**
 * Where the email link should land. Only same-site paths are accepted; the
 * server action and callback route re-validate this, so this is just a
 * first line of defence against `?next=https://evil.example`.
 */
function safeNext(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/create";
}

function LoginForm() {
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const authError = searchParams.get("error") === "auth";

  return (
    <MagicLinkForm
      id="login"
      next={next}
      initialError={
        authError
          ? "That link expired or was invalid. Request a new one."
          : undefined
      }
    />
  );
}

/**
 * Sign-in page. Same two-column layout as the homepage hero (copy + form on
 * the left, journal image on the right, gold glow behind), so "Sign in" feels
 * like the same place as the landing page rather than a separate app.
 */
export default function LoginPage() {
  return (
    <div className="waitlist-theme min-h-screen">
      <AppHeader
        right={
          <Link
            href="/"
            className="text-sm transition-opacity hover:opacity-80"
            style={{ color: "var(--text-secondary)" }}
          >
            Back to home
          </Link>
        }
      />

      <main className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] animate-pulse-glow sm:-right-40 sm:-top-40 sm:h-[700px] sm:w-[700px]"
          style={{
            background: "var(--gradient-gold-radial)",
            filter: "blur(20px)",
            opacity: 0.85,
          }}
        />

        <div className="container-nx relative grid items-center gap-0 pb-20 pt-8 sm:pb-24 sm:pt-12 lg:min-h-[calc(100vh-72px)] lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-[88px] lg:pt-12">
          <div className="animate-fade-up">
            <p className="nx-eyebrow">Sign in</p>

            <h1
              className="mt-4 sm:mt-5"
              style={{
                fontSize: "clamp(30px, 7.2vw, 52px)",
                lineHeight: 1.1,
                textWrap: "balance",
              }}
            >
              Sign in to continue
            </h1>

            <p
              className="nx-body mt-5 text-[16px] leading-relaxed sm:mt-6 sm:text-[18px]"
              style={{ maxWidth: "42ch" }}
            >
              Enter your email and we&rsquo;ll send you a link. No password
              needed.
            </p>

            {/* Mobile-only image, same crop as the homepage hero */}
            <div className="relative mt-8 lg:hidden">
              <div
                className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-xl"
                style={{
                  aspectRatio: "5 / 3.4",
                  boxShadow: "var(--glow-gold-sm)",
                }}
              >
                <Image
                  src="/brand/hero-journal-sunset.webp"
                  alt="A journal open beside the Tenderside manual on a desk at sunset"
                  fill
                  priority
                  sizes="(max-width: 640px) 92vw, 420px"
                  className="object-cover object-[50%_42%]"
                  quality={75}
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    boxShadow: "inset 0 0 48px 12px var(--near-black)",
                    opacity: 0.55,
                  }}
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 55%, var(--near-black) 100%)",
                    opacity: 0.35,
                  }}
                />
              </div>
            </div>

            <div className="mt-8 max-w-md sm:mt-8">
              <Suspense
                fallback={
                  <p style={{ color: "var(--text-tertiary)" }}>Loading…</p>
                }
              >
                <LoginForm />
              </Suspense>
            </div>
          </div>

          {/* Desktop image — same soft radial mask as the homepage */}
          <div className="relative hidden lg:block">
            <Image
              src="/brand/hero-journal-sunset.webp"
              alt="A journal open beside the Tenderside manual on a desk at sunset"
              width={1400}
              height={933}
              priority
              sizes="50vw"
              className="h-auto w-[122%] max-w-none animate-float"
              style={{
                margin: "0 -11%",
                maskImage:
                  "radial-gradient(ellipse 70% 68% at 50% 50%, #000 46%, transparent 88%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 70% 68% at 50% 50%, #000 46%, transparent 88%)",
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
