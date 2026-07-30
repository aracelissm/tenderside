import Image from "next/image";
import Link from "next/link";

/**
 * Slim waitlist footer — brand presence only.
 * Privacy/Terms stay as plain text until policies exist (needed before beta).
 */
export function Footer() {
  return (
    <footer
      className="border-t pb-12 pt-14 sm:pb-10 sm:pt-12"
      style={{ background: "var(--near-black)", borderColor: "var(--border-subtle)" }}
    >
      <div className="container-nx">
        <div
          className="flex flex-col items-start justify-between gap-8 border-b pb-10 sm:flex-row sm:items-center"
          style={{ borderColor: "var(--divider)" }}
        >
          <div>
            <Link
              href="/"
              className="flex items-center gap-3"
              aria-label="Tenderside home"
            >
              <Image
                src="/brand/tenderside-mark.webp"
                alt=""
                width={320}
                height={299}
                className="h-[36px] w-auto"
              />
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "26px",
                  letterSpacing: "0.14em",
                  color: "var(--brand-gold)",
                  lineHeight: 1,
                }}
              >
                TENDERSIDE
              </span>
            </Link>
            <p
              className="mt-4 italic"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "17px",
                color: "var(--text-secondary)",
                maxWidth: "32ch",
              }}
            >
              Being loved isn&rsquo;t the same as being understood.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            <a
              href="#join"
              className="transition-colors duration-fast hover:text-gold-300"
              style={{ fontSize: "var(--fs-small)", color: "var(--text-secondary)" }}
            >
              Join the early list
            </a>
            <span
              style={{ fontSize: "var(--fs-small)", color: "var(--text-tertiary)" }}
            >
              Privacy · Terms
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <span className="nx-caption">© 2026 Tenderside · Prime73 AI</span>
          <span className="nx-caption">Founding Member early list</span>
        </div>
      </div>
    </footer>
  );
}
