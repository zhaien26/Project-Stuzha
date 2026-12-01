import { lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AppShell } from './components/AppShell';
import { refreshCatalog } from './lib/catalog';
import { useShowcaseStore } from './lib/showcase/store';
import { useWishStore } from './lib/store';
import { HistoryPage } from './pages/History';
import { ImportPage } from './pages/Import';
import { LicensesPage } from './pages/Licenses';
import { NotFoundPage } from './pages/NotFound';
import { OverviewPage } from './pages/Overview';
import { SettingsPage } from './pages/Settings';
import { StatisticsPage } from './pages/Statistics';

// The showcase and the guide are loaded the first time they are opened, so the game data they carry
// does not slow down the screens people see first.
const ShowcasePage = lazy(() => import('./pages/Showcase').then((module) => ({ default: module.ShowcasePage })));
const GuidePage = lazy(() => import('./pages/Guide').then((module) => ({ default: module.GuidePage })));

export function App() {
  const init = useWishStore((state) => state.init);
  const initShowcase = useShowcaseStore((state) => state.init);

  useEffect(() => {
    void init();
    void initShowcase();
    void refreshCatalog();
  }, [init, initShowcase]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="history/:banner?" element={<HistoryPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="showcase" element={<ShowcasePage />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="guide" element={<GuidePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="licenses" element={<LicensesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
