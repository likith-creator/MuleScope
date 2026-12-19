import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NetworkBackground } from '../components/background';
import { MethodologyContent } from '../components/methodology/MethodologyContent';
import { LandingFooter, LandingNav } from './LandingPage';

/** Public Methodology page: same header and footer as the landing page, so it reads as one site. */
export default function PublicMethodologyPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative min-h-screen bg-base font-body text-ink antialiased">
      <NetworkBackground variant="hero" className="pointer-events-none fixed inset-0 z-0" />
      <LandingNav current="methodology" />
      <main className="relative z-10 px-6 pb-24 pt-10 md:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-6xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface/60 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:border-white/20 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
          <p className="mt-12 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">Methodology</p>
          <h1 className="mt-3 max-w-4xl font-display text-5xl leading-[1.02] text-ink md:text-7xl">
            How MuleScope detects mule rings
          </h1>
          <div className="mt-14">
            <MethodologyContent />
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
