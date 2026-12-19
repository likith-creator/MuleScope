import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout';
import { LandingPage } from './pages/LandingPage';
import EvaluationPage from './pages/EvaluationPage';
import InvestigationsPage from './pages/InvestigationsPage';
import MethodologyPage from './pages/MethodologyPage';
import NetworkPage from './pages/NetworkPage';
import OverviewPage from './pages/OverviewPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/app" element={<AppLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="network" element={<NetworkPage />} />
        <Route path="investigations" element={<InvestigationsPage />} />
        <Route path="evaluation" element={<EvaluationPage />} />
        <Route path="methodology" element={<MethodologyPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
