import { Reveal } from "@/components/ui/Reveal";
import { WaitlistForm } from "@/components/site/WaitlistForm";

/**
 * Final conversion band — same form, quieter framing, no scarcity theater.
 */
export function WaitlistClosing() {
  return (
    <section
      className="relative overflow-hidden border-t py-20 sm:py-24 lg:py-[96px]"
      style={{ borderColor: "var(--border-subtle)" }}
      aria-labelledby="closing-heading"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "var(--gradient-gold-radial)", opacity: 0.55 }}
      />

      <Reveal className="container-nx relative">
        <div className="mx-auto max-w-xl text-center">
          <h2
            id="closing-heading"
            style={{
              fontSize: "clamp(28px, 3.8vw, 42px)",
              lineHeight: 1.15,
              textWrap: "balance",
            }}
          >
            Be among the first to make yours.
          </h2>
          <p className="nx-body mx-auto mt-5 max-w-[40ch] text-[16px] leading-relaxed sm:mt-4">
            Join the early list as a Founding Member. Free while in beta.
          </p>

          <div className="mt-10 text-left sm:mt-8">
            <WaitlistForm id="closing" compact />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
