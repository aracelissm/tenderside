import Link from "next/link";

export const metadata = {
  title: "Access denied · Tenderside",
};

/**
 * Calm 403 for authenticated non-admins (and deep links they shouldn't open).
 */
export default function ForbiddenPage() {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-6 py-16"
      style={{ background: "#0B0B0D" }}
    >
      <p
        className="mb-3 text-[11px] font-medium uppercase tracking-[0.22em]"
        style={{ color: "#D4AF37" }}
      >
        403
      </p>
      <h1
        className="mb-3 text-center"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(28px, 5vw, 40px)",
          color: "#F1E4C6",
        }}
      >
        This door stays closed.
      </h1>
      <p
        className="mb-10 max-w-md text-center text-sm leading-relaxed"
        style={{ color: "#B8B2A6" }}
      >
        You don’t have permission to view this page. If you believe that’s a
        mistake, ask a TenderSide admin to update your role.
      </p>
      <Link
        href="/"
        className="inline-flex items-center justify-center rounded-full px-7 py-3 text-sm font-medium transition-opacity hover:opacity-90"
        style={{
          background: "#D4AF37",
          color: "#0B0B0D",
        }}
      >
        Back to home
      </Link>
    </div>
  );
}
