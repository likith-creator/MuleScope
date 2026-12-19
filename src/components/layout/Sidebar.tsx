import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Circle,
  FlaskConical,
  FolderSearch,
  LayoutDashboard,
  Network,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { NAV_ITEMS } from '../../lib/nav';
import { useUiStore } from '../../store/uiStore';
import type { NavItem } from '../../types';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Network,
  FolderSearch,
  FlaskConical,
  BookOpen,
};

function resolveIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? Circle;
}

/* Split NAV_ITEMS into Monitoring vs Analysis & Lab */
const MONITORING_LABELS = new Set(['Overview', 'Network Explorer', 'Investigations']);

function LogoMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 shadow-[0_0_20px_rgba(182,242,59,0.22)]',
        className,
      )}
    >
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        focusable="false"
        className="h-6 w-6 text-accent"
        fill="none"
      >
        <path
          d="M9 10 L16 22 L23 10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.8"
        />
        <circle cx="9" cy="10" r="2.8" fill="currentColor" />
        <circle cx="23" cy="10" r="2.8" fill="currentColor" />
        <circle cx="16" cy="22" r="3.2" fill="currentColor" />
      </svg>
    </div>
  );
}

function Wordmark() {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate font-heading text-base font-semibold leading-tight tracking-tight text-ink">
        MuleScope
      </span>
      <span className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
        Graph Intelligence · V2.4
      </span>
    </div>
  );
}

interface NavEntryProps {
  item: NavItem;
  collapsed: boolean;
  indicatorId: string;
  onNavigate?: () => void;
}

function NavEntry({ item, collapsed, indicatorId, onNavigate }: NavEntryProps) {
  const Icon = resolveIcon(item.icon);

  return (
    <NavLink
      to={item.to}
      end={item.to === '/app'}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base',
          collapsed && 'justify-center px-0',
          isActive ? 'text-ink' : 'text-ink-muted hover:bg-white/[0.04] hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={indicatorId}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              aria-hidden="true"
              className="absolute inset-0 rounded-xl border border-accent/25 bg-accent/[0.07] shadow-[0_0_24px_-6px_rgba(182,242,59,0.28)]"
            >
              <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent shadow-[0_0_8px_rgba(182,242,59,0.9)]" />
            </motion.span>
          )}
          <Icon
            size={16}
            className={cn(
              'relative z-10 shrink-0 transition-colors',
              isActive ? 'text-accent' : 'group-hover:text-ink',
            )}
            aria-hidden="true"
          />
          {!collapsed && (
            <span className="relative z-10 flex min-w-0 flex-1 items-center justify-between gap-2">
              <span className="truncate">{item.label}</span>
              {isActive && (
                <span className="shrink-0 rounded-md border border-accent/30 bg-accent/15 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-accent">
                  Active
                </span>
              )}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

interface NavListProps {
  collapsed: boolean;
  indicatorId: string;
  onNavigate?: () => void;
}

function NavList({ collapsed, indicatorId, onNavigate }: NavListProps) {
  const monitoring = NAV_ITEMS.filter((item) => MONITORING_LABELS.has(item.label));
  const analysis = NAV_ITEMS.filter((item) => !MONITORING_LABELS.has(item.label));

  return (
    <div className="flex flex-col gap-5">
      <div>
        {!collapsed && (
          <div className="mb-2 flex items-center gap-2 px-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted/75">
              Monitoring
            </span>
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
          </div>
        )}
        <ul className="flex flex-col gap-1">
          {monitoring.map((item) => (
            <li key={item.to}>
              <NavEntry
                item={item}
                collapsed={collapsed}
                indicatorId={indicatorId}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      </div>

      {analysis.length > 0 && (
        <div>
          {!collapsed && (
            <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted/75">
              Analysis & Lab
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {analysis.map((item) => (
              <li key={item.to}>
                <NavEntry
                  item={item}
                  collapsed={collapsed}
                  indicatorId={indicatorId}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Compact live engine status widget anchored above the sidebar footer. */
function CoreStatusCard() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-accent/10 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative flex items-start gap-2.5">
        {/* Mini glowing node icon */}
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-400/10">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8" stroke="#22d3ee" strokeWidth="1.2" strokeOpacity="0.6" />
            <ellipse
              cx="12"
              cy="12"
              rx="8"
              ry="3.2"
              stroke="currentColor"
              strokeWidth="1.2"
              transform="rotate(-30 12 12)"
            />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
            Core Status
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_6px_rgba(182,242,59,0.9)]" />
            ENGINE READY
          </p>
          <p className="mt-1 font-mono text-[10px] leading-relaxed text-ink-muted">
            Synthetic run · 6 banks
            <br />
            data fidelity: 100%
          </p>
        </div>
      </div>

      {/* Subtle telemetry wave */}
      <div className="mt-3 overflow-hidden border-t border-white/[0.06] pt-2.5" aria-hidden="true">
        <svg viewBox="0 0 200 24" className="h-5 w-full" fill="none">
          <defs>
            <linearGradient id="sidebarWave" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#b6f23b" stopOpacity="0.95" />
            </linearGradient>
          </defs>
<motion.path
            d="M0 12 Q 12 4, 25 12 T 50 12 T 75 12 T 100 12 T 125 12 T 150 12 T 175 12 T 200 12"
            stroke="url(#sidebarWave)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="220"
            initial={reduceMotion ? undefined : { strokeDashoffset: 80, opacity: 0.7 }}
            animate={
              reduceMotion
                ? undefined
                : { strokeDashoffset: [80, 0, 80], opacity: [0.7, 1, 0.7] }
            }
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      </div>
    </div>
  );
}

interface BackToSiteProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

/** Link from the dashboard back to the public website (landing page). */
function BackToSite({ collapsed, onNavigate }: BackToSiteProps) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      title="Back to website"
      aria-label="Back to website"
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.04] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        collapsed ? 'justify-center px-0' : 'justify-start',
      )}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span>Back to website</span>}
    </Link>
  );
}

export function Sidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeMobile = () => setMobileNavOpen(false);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen, setMobileNavOpen]);

  useEffect(() => {
    if (mobileNavOpen) {
      closeButtonRef.current?.focus();
    }
  }, [mobileNavOpen]);

  return (
    <>
      {/* Desktop sidebar: hidden below md, collapsible between w-64 and w-20 */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-surface/85 backdrop-blur-xl transition-[width] duration-300 ease-out md:flex',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <Link
          to="/"
          title="MuleScope home"
          aria-label="MuleScope home"
          className={cn(
            'flex h-16 shrink-0 items-center gap-3 border-b border-border px-4 transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
            collapsed && 'justify-center px-0',
          )}
        >
          <LogoMark />
          {!collapsed && <Wordmark />}
        </Link>

        <nav id="primary-nav" aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
          <NavList collapsed={collapsed} indicatorId="nav-active" />
        </nav>

        {!collapsed && (
          <div className="px-3 pb-3">
            <CoreStatusCard />
          </div>
        )}

        <div className="flex flex-col gap-1 border-t border-border p-3">
          <BackToSite collapsed={collapsed} />
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="primary-nav"
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.04] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              collapsed ? 'justify-center px-0' : 'justify-start',
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Mobile off-canvas drawer: rendered only below md while open */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            aria-hidden="true"
            onClick={closeMobile}
            className="fixed inset-0 z-40 bg-base/70 backdrop-blur-sm md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileNavOpen && (
          <motion.aside
            key="mobile-nav-drawer"
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface/95 backdrop-blur-xl md:hidden"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
              <div className="flex items-center gap-3">
                <LogoMark />
                <Wordmark />
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
              <NavList collapsed={false} indicatorId="nav-active-mobile" onNavigate={closeMobile} />
            </nav>

            <div className="px-3 pb-3">
              <CoreStatusCard />
            </div>

            <div className="border-t border-border p-3">
              <BackToSite collapsed={false} onNavigate={closeMobile} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}