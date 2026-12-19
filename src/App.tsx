import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout';
import { LandingPage } from './pages/LandingPage';
import EvaluationPage from './pages/EvaluationPage';
import InvestigationsPage from './pages/InvestigationsPage';
import MethodologyPage from './pages/MethodologyPage';
import NetworkPage from './pages/NetworkPage';
import OverviewPage from './pages/OverviewPage';
import PublicMethodologyPage from './pages/PublicMethodologyPage';

/**
 * Opacity-only fade between the landing page, the public Methodology page and the dashboard.
 * Opacity (not transform) keeps `position: fixed` backgrounds and sticky headers correct while it runs.
 */
function SiteFade({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  const location = useLocation();
  // All /app/* routes share one key, so moving between dashboard pages is handled by the dashboard's own transition.
  const group = location.pathname.startsWith('/app') ? 'app' : location.pathname;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={group}>
        <Route path="/" element={<SiteFade><LandingPage /></SiteFade>} />
        <Route path="/methodology" element={<SiteFade><PublicMethodologyPage /></SiteFade>} />
        <Route path="/app" element={<SiteFade><AppLayout /></SiteFade>}>
          <Route index element={<OverviewPage />} />
          <Route path="network" element={<NetworkPage />} />
          <Route path="investigations" element={<InvestigationsPage />} />
          <Route path="evaluation" element={<EvaluationPage />} />
          <Route path="methodology" element={<MethodologyPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}
