import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/mvp/AppHeader";
import { Button } from "@/components/ui/Button";
import { confirmSignIn } from "@/app/actions/auth";

export const metadata: Metadata = {
  title: "Finish signing in",
  robots: { index: false, follow: false, nocache: true },
};

type Props = {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
};

/**
 * The page a sign-in email now lands on. Opening it does NOT sign anyone in:
 * only pressing the button does (see confirmSignIn). That keeps email security
 * scanners from using up the one-time link before the person taps it.
 */
export default async function ConfirmSignInPage({ searchParams }: Props) {
  const { token_hash, type, next } = await searchParams;

  // Nothing to confirm: wrong or old link.
  if (!token_hash || !type) redirect("/login?error=auth");

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-page)" }}>
      <AppHeader />
      <main className="relative flex min-h-[calc(100vh-72px)] items-center justify-center px-5 py-16">
        <div className="relative max-w-[440px] text-center">
          <Image
            src="/brand/tenderside-mark.webp"
            alt=""
            width={320}
            height={299}
            className="mx-auto mb-7 h-16 w-auto"
            style={{ filter: "drop-shadow(0 0 28px rgba(212,175,55,0.4))" }}
            priority
          />
          <h1
            className="mb-3"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(30px, 5vw, 38px)",
              fontWeight: 400,
              color: "var(--warm-champagne)",
              lineHeight: 1.15,
            }}
          >
            You&rsquo;re almost in.
          </h1>
          <p className="mb-8 text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Tap the button to finish signing in.
          </p>

          <form action={confirmSignIn}>
            <input type="hidden" name="token_hash" value={token_hash} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="next" value={next ?? ""} />
            <Button type="submit" className="min-w-[200px]">
              Continue
            </Button>
          </form>

          <p className="mt-6 text-xs" style={{ color: "var(--text-tertiary)" }}>
            We ask for this extra tap so your link isn&rsquo;t used up before you open it.
          </p>
        </div>
      </main>
    </div>
  );
}
