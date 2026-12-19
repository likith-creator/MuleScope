import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { NetworkBackground } from '../components/background';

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

function LandingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? 'border-line bg-base' : 'border-transparent bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 md:px-12">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="h-4 w-4 rounded-[3px] bg-accent" aria-hidden="true" />
          <span className="font-display text-xl text-ink">MuleScope</span>
        </Link>

        <div className="flex items-center gap-6 md:gap-8">
          <a href="#features" className="hidden text-sm text-ink-muted transition-colors hover:text-ink sm:inline">
            Features
          </a>
          <a href="#how" className="hidden text-sm text-ink-muted transition-colors hover:text-ink sm:inline">
            How it works
          </a>
          <Link to="/app/methodology" className="hidden text-sm text-ink-muted transition-colors hover:text-ink sm:inline">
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
    <section className="relative z-10 flex min-h-[90vh] flex-col justify-center px-6 pb-24 pt-32 md:px-12 lg:px-20">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal delay={0}>
          <Eyebrow>Cross-bank mule network detection</Eyebrow>
        </Reveal>

        <Reveal delay={0.08}>
          <h1
            className="mt-6 font-display text-ink"
            style={{ fontSize: 'clamp(56px, 8vw, 112px)', lineHeight: 0.95, letterSpacing: '-0.02em' }}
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
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Product preview                                                  */
/* ------------------------------------------------------------------ */

interface Pt {
  x: number;
  y: number;
}

/** Indices 0-12 are ordinary accounts, 13-17 are the flagged ring. */
const POINTS: Pt[] = [
  { x: 40, y: 60 },
  { x: 95, y: 40 },
  { x: 130, y: 95 },
  { x: 60, y: 135 },
  { x: 32, y: 190 },
  { x: 104, y: 172 },
  { x: 160, y: 150 },
  { x: 185, y: 62 },
  { x: 214, y: 118 },
  { x: 245, y: 44 },
  { x: 262, y: 178 },
  { x: 118, y: 236 },
  { x: 56, y: 250 },
  { x: 320, y: 170 },
  { x: 358, y: 182 },
  { x: 343, y: 227 },
  { x: 297, y: 227 },
  { x: 282, y: 182 },
];
const RING_FROM = 13;
const HUB_IDX = new Set<number>([6, 8, 9]);
const LINKS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 6], [6, 8], [8, 7], [7, 9], [6, 3], [3, 0],
  [3, 5], [5, 6], [4, 5], [5, 11], [11, 12], [4, 12], [8, 10], [10, 9],
  [10, 17],
];
const RING_LINKS: ReadonlyArray<readonly [number, number]> = [
  [13, 14], [14, 15], [15, 16], [16, 17], [17, 13],
];

const STATS: ReadonlyArray<{ label: string; value: string; tone?: 'risk' }> = [
  { label: 'Accounts', value: '2,400' },
  { label: 'Flagged rings', value: '12', tone: 'risk' },
  { label: 'Precision', value: '94%' },
  { label: 'False positives', value: '3' },
];

function ProductPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  // Tilt flattens from 8deg to 0deg as the frame travels into the centre of the viewport.
  const tilt = useTransform(scrollYProgress, [0, 0.5], [reduce ? 0 : 8, 0]);
  const transform = useMotionTemplate`perspective(1600px) rotateX(${tilt}deg)`;

  return (
    <div id="features" ref={ref} className="relative z-10 bg-base px-6 py-24 md:px-12 lg:px-20">
      <motion.div
        style={{ transform }}
        className="mx-auto max-w-6xl rounded-card border border-line bg-surface"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-ink-muted/20" aria-hidden="true" />
          <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            demo · synthetic
          </span>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-[1.6fr_1fr] md:p-6">
          <div className="rounded-card border border-line bg-base p-3">
            <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label="Demo account network graph">
              {LINKS.map(([a, b]) => {
                const p = POINTS[a];
                const q = POINTS[b];
                if (!p || !q) return null;
                return (
                  <line
                    key={`l-${a}-${b}`}
                    x1={p.x}
                    y1={p.y}
                    x2={q.x}
                    y2={q.y}
                    className="stroke-ink-muted"
                    strokeOpacity={0.2}
                    strokeWidth={1}
                  />
                );
              })}
              {RING_LINKS.map(([a, b], i) => {
                const p = POINTS[a];
                const q = POINTS[b];
                if (!p || !q) return null;
                return (
                  <motion.line
                    key={`r-${a}-${b}`}
                    x1={p.x}
                    y1={p.y}
                    x2={q.x}
                    y2={q.y}
                    className="stroke-risk-high"
                    strokeWidth={1.2}
                    strokeOpacity={0.6}
                    animate={reduce ? undefined : { strokeOpacity: [0.3, 0.9, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
                  />
                );
              })}
              {POINTS.map((p, i) => {
                if (i >= RING_FROM) {
                  return (
                    <motion.circle
                      key={`n-${i}`}
                      cx={p.x}
                      cy={p.y}
                      r={3.2}
                      className="fill-risk-high"
                      animate={reduce ? undefined : { fillOpacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: (i - RING_FROM) * 0.3 }}
                    />
                  );
                }
                const isHub = HUB_IDX.has(i);
                return (
                  <circle
                    key={`n-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r={isHub ? 4.5 : 2.5}
                    className={isHub ? 'fill-accent' : 'fill-ink-muted'}
                    fillOpacity={isHub ? 1 : 0.6}
                  />
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {STATS.map((s, i) => (
              <div
                key={s.label}
                className={`flex flex-col justify-between rounded-card border border-line bg-surface-raised p-4 ${
                  i === 0 ? 'row-span-2 p-6' : ''
                }`}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">{s.label}</p>
                <p
                  className={`mt-6 font-mono ${i === 0 ? 'text-5xl' : 'text-3xl'} ${
                    s.tone === 'risk' ? 'text-risk-high' : 'text-ink'
                  }`}
                >
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <p className="mx-auto mt-4 max-w-6xl font-mono text-[11px] text-ink-muted">
        Demo values · static placeholder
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
    <section id="problem" className="relative z-10 bg-base px-6 py-28 md:px-12 lg:px-20">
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
    <section id="how" className="relative z-10 bg-base px-6 py-28 md:px-12 lg:px-20">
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
    <section id="cta" className="relative z-10 bg-base px-6 pb-28 md:px-12 lg:px-20">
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

function LandingFooter() {
  return (
    <footer className="relative z-10 border-t border-line bg-base px-6 py-10 md:px-12 lg:px-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <span className="font-display text-xl text-ink">MuleScope</span>
        <nav className="flex flex-wrap gap-6 text-sm text-ink-muted">
          <a href="#features" className="transition-colors hover:text-ink">Features</a>
          <a href="#how" className="transition-colors hover:text-ink">How it works</a>
          <Link to="/app/methodology" className="transition-colors hover:text-ink">Methodology</Link>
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

export function LandingPage() {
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
