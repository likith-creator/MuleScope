import { Menu, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { getPageTitle } from '../../lib/nav';
import { useUiStore } from '../../store/uiStore';

export function TopBar() {
  const { pathname } = useLocation();
  const title = getPageTitle(pathname);
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border bg-base/70 px-4 py-3 backdrop-blur-xl md:flex-nowrap md:px-8">
      <button
        type="button"
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open navigation"
        aria-controls="mobile-drawer"
        aria-expanded={mobileNavOpen}
        className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-semibold text-ink md:flex-none md:text-xl">
        {title}
      </h1>

      <div className="order-last w-full md:order-none md:ml-auto md:w-56 lg:w-80">
        <label htmlFor="global-search" className="sr-only">
          Search
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="global-search"
            type="search"
            placeholder="Search accounts, clusters, cases"
            className="w-full rounded-pill border border-border bg-surface/70 py-2 pl-9 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-cyan/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan/60"
          />
        </div>
      </div>

      <span className="inline-flex shrink-0 animate-pulse-amber items-center gap-2 rounded-pill border border-amber/50 bg-amber/10 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-amber md:text-xs">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-amber" />
        </span>
        SIMULATION · SYNTHETIC DATA ONLY
      </span>
    </header>
  );
}
