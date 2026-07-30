import { Reveal } from "@/components/ui/Reveal";

const IS = [
  "A living personal manual, written in your own words",
  "Nine honest sections — one question at a time",
  "Made to hand to the people who love you",
  "A conversation with a clear start and end",
] as const;

const IS_NOT = [
  "A journaling app",
  "A personality test or archetype quiz",
  "Therapy, coaching, or an AI companion",
  "A social network",
] as const;

/**
 * Short is / is not contrast — clarity without cold SaaS feature grids.
 */
export function WaitlistContrast() {
  return (
    <section
      id="what-it-is"
      className="border-y py-20 sm:py-[72px] md:py-24"
      style={{
        background: "var(--surface-1)",
        borderColor: "var(--border-subtle)",
      }}
      aria-labelledby="contrast-heading"
    >
      <div className="container-nx">
        <Reveal>
          <div className="mx-auto max-w-[40ch] text-center">
            <h2
              id="contrast-heading"
              style={{ fontSize: "clamp(28px, 3.4vw, 38px)" }}
            >
              What Tenderside is — and isn&rsquo;t
            </h2>
            <p className="nx-body mt-4 text-[15px] leading-relaxed sm:mt-3">
              Built for understanding between people. Not for talking to an AI.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:mt-10 md:grid-cols-2 md:gap-6">
          <Reveal>
            <article
              className="h-full rounded-xl border p-6 sm:p-8"
              style={{
                background: "var(--surface-2)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <h3
                className="nx-eyebrow"
                style={{ fontSize: "var(--fs-caption)" }}
              >
                What it is
              </h3>
              <ul className="mt-5 flex flex-col gap-4">
                {IS.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-2 block h-1.5 w-1.5 shrink-0 rounded-pill"
                      style={{ background: "var(--brand-gold)" }}
                    />
                    <span
                      className="text-[15px] leading-relaxed sm:text-[16px]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>

          <Reveal delay={80}>
            <article
              className="h-full rounded-xl border p-6 sm:p-8"
              style={{
                background: "var(--surface-2)",
                borderColor: "var(--border-default)",
              }}
            >
              <h3
                className="nx-eyebrow"
                style={{
                  fontSize: "var(--fs-caption)",
                  color: "var(--text-tertiary)",
                }}
              >
                What it is not
              </h3>
              <ul className="mt-5 flex flex-col gap-4">
                {IS_NOT.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-2 block h-1.5 w-1.5 shrink-0 rounded-pill"
                      style={{ background: "var(--text-tertiary)", opacity: 0.6 }}
                    />
                    <span
                      className="text-[15px] leading-relaxed sm:text-[16px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
