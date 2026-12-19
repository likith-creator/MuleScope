import { AnimatePresence, motion } from 'framer-motion';
import {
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
import { NavLink } from 'react-router-dom';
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

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={cn('h-8 w-8 shrink-0', className)}
      fill="none"
    >
      <rect x="1" y="1" width="30" height="30" rx="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 11 L16 22 L22 11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeOpacity="0.7"
      />
      <circle cx="10" cy="11" r="2.5" fill="currentColor" />
      <circle cx="22" cy="11" r="2.5" fill="currentColor" />
      <circle cx="16" cy="22" r="3" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

function Wordmark() {
  return (
    <span className="truncate font-heading text-lg font-semibold tracking-tight text-ink">
      MuleScope
    </span>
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
      end={item.to === '/'}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'relative isolate flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-base',
          collapsed && 'justify-center',
          isActive ? 'text-ink' : 'text-ink-muted hover:bg-white/5 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={indicatorId}
              aria-hidden="true"
              className="absolute inset-0 -z-10 rounded-xl bg-cyan/10 ring-1 ring-cyan/40 shadow-glow-cyan"
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            />
          )}
          <Icon
            className={cn('h-5 w-5 shrink-0', isActive && 'text-cyan')}
            aria-hidden="true"
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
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
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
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
          'fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-surface/80 backdrop-blur-xl transition-[width] duration-300 ease-out md:flex',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center gap-3 border-b border-border px-4',
            collapsed && 'justify-center px-0',
          )}
        >
          <LogoMark className="text-cyan" />
          {!collapsed && <Wordmark />}
        </div>

        <nav id="primary-nav" aria-label="Primary" className="flex-1 overflow-y-auto p-3">
          <NavList collapsed={collapsed} indicatorId="nav-active" />
        </nav>

        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="primary-nav"
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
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
                <LogoMark className="text-cyan" />
                <Wordmark />
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Primary" className="flex-1 overflow-y-auto p-3">
              <NavList collapsed={false} indicatorId="nav-active-mobile" onNavigate={closeMobile} />
            </nav>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
