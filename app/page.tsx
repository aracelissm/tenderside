import { Nav } from "@/components/site/Nav";
import { WaitlistHero } from "@/components/site/WaitlistHero";
import { WaitlistContrast } from "@/components/site/WaitlistContrast";
import { WaitlistFeeling } from "@/components/site/WaitlistFeeling";
import { WaitlistClosing } from "@/components/site/WaitlistClosing";
import { Footer } from "@/components/site/Footer";

/**
 * Homepage: relational hero + magic-link sign-in. The hero, contrast, feeling
 * and closing sections are all live (the "Waitlist*" component names are
 * historical; the waitlist flow itself has been removed).
 *
 * `.waitlist-theme` applies the brief palette when design-system tokens diverge
 * (near-black #1F1D1B, antique gold #B08D3E, pearl #F5F1EB).
 */
export default function Home() {
  return (
    <div className="waitlist-theme min-h-screen">
      <Nav />
      <main>
        <WaitlistHero />
        <WaitlistContrast />
        <WaitlistFeeling />
        <WaitlistClosing />
      </main>
      <Footer />
    </div>
  );
}
