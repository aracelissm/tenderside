import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { MagicLinkForm } from "@/components/MagicLinkForm";

/**
 * Hero: exact relational copy + Founding Member framing + magic-link sign-in.
 * (The waitlist form it used to hold still exists at components/WaitlistForm.tsx
 * and /api/waitlist still works; neither is linked from the page now.)
 *
 * Mobile: headline first, then a warm cropped journal image, then the form
 * (thumb-friendly, one primary CTA). Desktop: two-column layout with the
 * soft-masked image on the right — unchanged visual treatment.
 */
export function WaitlistHero() {
  return (
    <section
      className="relative overflow-hidden"
      id="join"
      aria-labelledby="waitlist-headline"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] animate-pulse-glow sm:-right-40 sm:-top-40 sm:h-[700px] sm:w-[700px]"
        style={{
          background: "var(--gradient-gold-radial)",
          filter: "blur(20px)",
          opacity: 0.85,
        }}
      />

      <div className="container-nx relative grid items-center gap-0 pb-20 pt-8 sm:pb-24 sm:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-[88px] lg:pt-20">
        <div className="animate-fade-up">
          <p className="nx-eyebrow">Founding Member</p>

          <h1
            id="waitlist-headline"
            className="mt-4 sm:mt-5"
            style={{
              fontSize: "clamp(30px, 7.2vw, 52px)",
              lineHeight: 1.1,
              textWrap: "balance",
            }}
          >
            Being loved isn&rsquo;t the same as being understood.
          </h1>

          <p
            className="nx-body mt-5 text-[16px] leading-relaxed sm:mt-6 sm:text-[18px]"
            style={{ maxWidth: "42ch" }}
          >
            A living personal manual — nine honest questions, answered in your
            own words, made for the people who matter most.
          </p>

          {/*
            Mobile-only hero image: short, center-cropped frame so the desk /
            journal warmth lands without pushing the form below the fold.
            Same asset as desktop — Next serves a smaller width via sizes.
          */}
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
              {/* Soft edge so the crop feels intimate, not like a hard card */}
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

          <p className="nx-caption mt-8 sm:mt-6">
            Free while in beta. Takes about 30 minutes.
          </p>

          <div className="mt-7 max-w-md sm:mt-8">
            <MagicLinkForm id="hero" />
          </div>
        </div>

        {/* Desktop image — same soft radial mask as before */}
        <Reveal className="relative hidden lg:block">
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
        </Reveal>
      </div>
    </section>
  );
}
