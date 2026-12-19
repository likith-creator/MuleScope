import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { NetworkBackground } from '../components/background';
import { LandingPreview } from '../components/landing/LandingPreview';
import { HeroOrbitSphere } from '../components/landing/HeroOrbitSphere';

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

interface RevealProps {
  children: ReactNode;
  /** Delay in seconds before the fade-up starts. */
  delay?: number;
  className?: string;
}

/** Fade-up scroll reveal. Renders children without motion when reduced motion is preferred. */
function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, delay }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted">{children}</p>;
}

/* ------------------------------------------------------------------ */
/* 0. Nav                                                              */
/* ------------------------------------------------------------------ */

export interface LandingNavProps {
  /** Highlights the matching link when the nav is shown on a page other than the landing page. */
  current?: 'methodology';
}

export function LandingNav({ current }: LandingNavProps = {}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkClass = (active: boolean) =>
    `hidden text-sm transition-colors hover:text-ink sm:inline ${active ? 'text-ink' : 'text-ink-muted'}`;

  return (
    <header
      className={`sticky top-0 z-50 border-b px-6 transition-colors duration-300 md:px-12 lg:px-20 ${
        scrolled || current ? 'border-line bg-base' : 'border-transparent bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="h-4 w-4 rounded-[3px] bg-accent" aria-hidden="true" />
          <span className="font-display text-xl text-ink">MuleScope</span>
        </Link>

        <div className="flex items-center gap-6 md:gap-8">
          <Link to="/#features" className={linkClass(false)}>
            Features
          </Link>
          <Link to="/#how" className={linkClass(false)}>
            How it works
          </Link>
          <Link
            to="/methodology"
            aria-current={current === 'methodology' ? 'page' : undefined}
            className={linkClass(current === 'methodology')}
          >
            Methodology
          </Link>
          <Link
            to="/app"
            className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-opacity hover:opacity-90"
          >
            Launch demo
          </Link>
        </div>
      </nav>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Hero                                                             */
/* ------------------------------------------------------------------ */

function Hero() {
  return (
    <section className="relative z-10 flex min-h-[90vh] flex-col justify-center px-6 pb-24 pt-28 md:px-12 lg:px-20">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left column: existing headline, copy, buttons, and pill */}
        <div>
          <Reveal delay={0}>
            <Eyebrow>Cross-bank mule network detection</Eyebrow>
          </Reveal>

          <Reveal delay={0.08}>
            <h1
              className="mt-6 font-display text-ink"
              style={{ fontSize: 'clamp(52px, 6.8vw, 96px)', lineHeight: 0.96, letterSpacing: '-0.02em' }}
            >
              Follow the money.
              <br />
              <span className="hero-fade">Expose the ring.</span>
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mt-8 max-w-xl text-lg text-ink-muted">
              Cross-bank graph analytics that separate legitimate hubs from money mules before the ring moves on.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/app"
                className="inline-flex items-center rounded-lg border border-accent bg-accent px-5 py-3 text-sm font-medium text-accent-fg transition-colors hover:border-white/20"
              >
                Launch demo
              </Link>
              <a
                href="#how"
                className="inline-flex items-center rounded-lg border border-line px-5 py-3 text-sm font-medium text-ink"
              >
                See how it works
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.32}>
            <div className="mt-10">
              <span className="inline-flex animate-breathe items-center rounded-pill border border-amber px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-amber">
                Simulation · synthetic data only
              </span>
            </div>
          </Reveal>
        </div>

        {/* Right column: live glowing 3D orbit sphere */}
        <Reveal delay={0.16} className="flex items-center justify-center lg:justify-end">
          <HeroOrbitSphere />
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Product preview                                                  */
/* ------------------------------------------------------------------ */

function ProductPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  // Tilt flattens from 8deg to 0deg as the frame travels into the centre of the viewport.
  const tilt = useTransform(scrollYProgress, [0, 0.5], [reduce ? 0 : 8, 0]);
  const transform = useMotionTemplate`perspective(1600px) rotateX(${tilt}deg)`;

  return (
    <div id="features" ref={ref} className="relative z-10 px-6 py-24 md:px-12 lg:px-20">
      <motion.div
        style={{ transform }}
        className="relative mx-auto max-w-6xl overflow-hidden rounded-card border border-line bg-surface shadow-[0_40px_120px_-30px_rgba(182,242,59,0.18)]"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            live preview · synthetic data
          </span>
        </div>

        <LandingPreview />
      </motion.div>

      <p className="mx-auto mt-4 max-w-6xl font-mono text-[11px] text-ink-muted">
        Live from the same synthetic run as the dashboard. Nothing on this card is hardcoded.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Problem                                                          */
/* ------------------------------------------------------------------ */

const PROBLEM_STATS: ReadonlyArray<{ figure: string; text: string; offset: string }> = [
  { figure: '1 in 3', text: 'flagged hubs is a legitimate payments aggregator.', offset: '' },
  { figure: '4.2 days', text: 'median time a mule account is active before it moves funds.', offset: 'md:mt-12' },
  { figure: '70%', text: 'of mule accounts are opened by real customers.', offset: 'md:mt-6' },
];

function Problem() {
  return (
    <section id="problem" className="relative z-10 px-6 py-28 md:px-12 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Eyebrow>The problem</Eyebrow>
        </Reveal>

        <Reveal delay={0.08}>
          <h2 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] text-ink md:text-6xl">
            Hubs and mules look alike on paper.
          </h2>
        </Reveal>

        <Reveal delay={0.16}>
          <p className="mt-6 max-w-2xl text-base text-ink-muted">
            Both receive, hold and forward funds across many counterparties. Rules built on volume and velocity
            flag the legitimate aggregator as often as the ring, and an analyst is left to tell them apart by hand.
          </p>
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-12">
          {PROBLEM_STATS.map((s, i) => (
            <Reveal key={s.figure} delay={i * 0.08} className={s.offset}>
              <div className="border-t border-line pt-6">
                <p className="font-mono text-4xl text-ink">{s.figure}</p>
                <p className="mt-3 max-w-xs text-ink-muted">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.24}>
          <p className="mt-12 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            Illustrative demo figures
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. How it works                                                     */
/* ------------------------------------------------------------------ */

const STEPS: ReadonlyArray<{ n: string; title: string; body: string }> = [
  {
    n: '01',
    title: 'Ingest',
    body: 'Transactions from partner banks are normalised into one account graph.',
  },
  {
    n: '02',
    title: 'Score',
    body: 'Each account gets a hub-vs-mule score from structure, timing and flow.',
  },
  {
    n: '03',
    title: 'Investigate',
    body: 'Analysts open a ring, trace the money path and export evidence.',
  },
];

function HowItWorks() {
  return (
    <section id="how" className="relative z-10 px-6 py-28 md:px-12 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Eyebrow>How it works</Eyebrow>
        </Reveal>

        <div className="relative mt-20 md:grid md:grid-cols-[1fr_1.25fr_0.9fr] md:gap-10">
          <div aria-hidden="true" className="absolute inset-x-0 top-[5px] hidden h-px bg-line md:block" />

          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.16} className={i === 0 ? '' : 'mt-14 md:mt-0'}>
              <span className="relative block h-2.5 w-2.5 rounded-full border border-ink-muted bg-base" aria-hidden="true" />
              <p className="mt-6 font-mono text-xs text-ink-muted">{s.n}</p>
              <h3 className="mt-2 font-display text-4xl text-ink">{s.title}</h3>
              <p className="mt-3 max-w-xs text-ink-muted">{s.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. CTA band                                                         */
/* ------------------------------------------------------------------ */

function CtaBand() {
  return (
    <section id="cta" className="relative z-10 px-6 pb-28 md:px-12 lg:px-20">
      <Reveal className="mx-auto flex max-w-6xl flex-col gap-10 rounded-card border border-line bg-surface px-8 py-14 md:flex-row md:items-end md:justify-between md:px-14">
        <div>
          <h2 className="font-display text-5xl leading-[1.02] text-ink md:text-6xl">
            See a ring before it moves.
          </h2>
          <p className="mt-4 max-w-md text-ink-muted">
            Open the demo network, follow a flagged cluster and export the evidence trail.
          </p>
        </div>
        <Link
          to="/app"
          className="inline-flex shrink-0 items-center rounded-lg bg-accent px-5 py-3 text-sm font-medium text-accent-fg transition-opacity hover:opacity-90"
        >
          Launch demo
        </Link>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Footer                                                           */
/* ------------------------------------------------------------------ */

export function LandingFooter() {
  return (
    <footer className="relative z-10 border-t border-line bg-base/70 px-6 py-10 md:px-12 lg:px-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <span className="font-display text-xl text-ink">MuleScope</span>
        <nav className="flex flex-wrap gap-6 text-sm text-ink-muted">
          <Link to="/#features" className="transition-colors hover:text-ink">Features</Link>
          <Link to="/#how" className="transition-colors hover:text-ink">How it works</Link>
          <Link to="/methodology" className="transition-colors hover:text-ink">Methodology</Link>
        </nav>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-[12px] text-ink-muted">
        Simulation only. All accounts, transactions and figures are synthetic.
      </p>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

/** Scrolls to the section named in the URL hash (e.g. /#how) when the landing page is opened or the hash changes. */
function useScrollToHash(): void {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hash]);
}

export function LandingPage() {
  useScrollToHash();
  return (
    <div className="relative min-h-screen bg-base font-body text-ink antialiased">
      <NetworkBackground variant="hero" className="pointer-events-none fixed inset-0 z-0" />
      <LandingNav />
      <Hero />
      <ProductPreview />
      <Problem />
      <HowItWorks />
      <CtaBand />
      <LandingFooter />
    </div>
  );
}

export default LandingPage;