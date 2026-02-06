import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store';
import OnboardingFlow from './components/onboarding/OnboardingFlow';
import Layout from './components/layout/Layout';
import TimetablePage from './pages/TimetablePage';
import StudyNowPage from './pages/StudyNowPage';
import AnalyticsPage from './pages/AnalyticsPage';

function App() {
  const onboardingComplete = useStore((s) => s.onboardingComplete);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={onboardingComplete ? <TimetablePage /> : <OnboardingFlow />} />
          <Route path="now" element={onboardingComplete ? <StudyNowPage /> : <Navigate to="/" replace />} />
          <Route path="analytics" element={onboardingComplete ? <AnalyticsPage /> : <Navigate to="/" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
