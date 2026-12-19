import { AnimatePresence } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { useUiStore } from '../../store/uiStore';
import { NetworkBackground } from '../background';
import { PageTransition } from './PageTransition';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export default function AppLayout() {
  const location = useLocation();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  return (
    <div className="relative min-h-screen bg-base">
      <NetworkBackground variant="subtle" />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-accent-fg focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-base"
      >
        Skip to content
      </a>

      <Sidebar />

      <div
        className={cn(
          'relative z-10 flex min-h-screen flex-col pl-0 transition-[padding] duration-300 ease-out',
          collapsed ? 'md:pl-20' : 'md:pl-64',
        )}
      >
        <TopBar />

        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none md:px-8 md:py-8">
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </main>
      </div>

      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
    </div>
  );
}
