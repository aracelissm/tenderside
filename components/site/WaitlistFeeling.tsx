import { Reveal } from "@/components/ui/Reveal";

/**
 * Emotional core of the waitlist page — the receiving moment in one line.
 * Spacious, quiet; no feature chrome.
 */
export function WaitlistFeeling() {
  return (
    <section
      className="relative overflow-hidden py-24 sm:py-28 md:py-32"
      aria-labelledby="feeling-heading"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: "var(--gradient-gold-radial)",
          opacity: 0.35,
        }}
      />

      <Reveal className="container-nx relative">
        <div className="mx-auto max-w-[36ch] text-center">
          <p className="nx-eyebrow">The moment that matters</p>

          <h2
            id="feeling-heading"
            className="mt-6 italic"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(26px, 3.6vw, 36px)",
              lineHeight: 1.35,
              fontWeight: "var(--fw-regular)",
              color: "var(--gold-100)",
              textWrap: "balance",
            }}
          >
            The rare moment when someone you love looks at you and says some
            version of: &ldquo;Oh. That&rsquo;s why.&rdquo;
          </h2>

          <div
            aria-hidden
            className="mx-auto mt-8 h-px w-12"
            style={{ background: "var(--border-strong)" }}
          />
        </div>
      </Reveal>
    </section>
  );
}
