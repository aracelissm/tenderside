import Link from "next/link";
import { AppHeader } from "@/components/mvp/AppHeader";

export default function ShareNotFound() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader />
      <main className="mx-auto max-w-md px-5 py-24 text-center">
        <h1
          className="mb-3"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 28,
            color: "var(--warm-champagne)",
          }}
        >
          This link is no longer available
        </h1>
        <p className="mb-8 text-sm" style={{ color: "var(--text-secondary)" }}>
          It may have expired or been revoked by the person who shared it.
        </p>
        <Link href="/" style={{ color: "var(--antique-gold)" }}>
          Go to Tenderside
        </Link>
      </main>
    </div>
  );
}
