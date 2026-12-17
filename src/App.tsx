/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { EcosystemProvider } from './context/EcosystemContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BottomNav } from './components/BottomNav';
import { Home } from './pages/Home';

const Explore = lazy(() =>
  import('./pages/Explore').then((m) => ({ default: m.Explore }))
);
const ListingDetail = lazy(() =>
  import('./pages/ListingDetail').then((m) => ({ default: m.ListingDetail }))
);
const Demands = lazy(() =>
  import('./pages/Demands').then((m) => ({ default: m.Demands }))
);
const Saved = lazy(() =>
  import('./pages/Saved').then((m) => ({ default: m.Saved }))
);
const LocationsPage = lazy(() =>
  import('./pages/LocationsPage').then((m) => ({ default: m.LocationsPage }))
);
const TermsPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);

const SearchOverlay = lazy(() =>
  import('./components/market/SearchOverlay').then((m) => ({ default: m.SearchOverlay }))
);
const MenuSheet = lazy(() =>
  import('./components/market/MenuSheet').then((m) => ({ default: m.MenuSheet }))
);
const ListSpaceSheet = lazy(() =>
  import('./components/market/ListSpaceSheet').then((m) => ({ default: m.ListSpaceSheet }))
);
const WhatsAppBookingSheet = lazy(() =>
  import('./components/market/WhatsAppBookingSheet').then((m) => ({ default: m.WhatsAppBookingSheet }))
);

function RouteFallback() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
      <div className="h-10 w-64 rounded-xl bg-[#F3F2EC] animate-pulse" />
      <div className="h-72 rounded-2xl bg-[#F3F2EC] animate-pulse" />
    </main>
  );
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const { searchOpen, menuOpen, listSpaceOpen, whatsappTarget } = useMarketplace();
  const isDashboard = pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF7] text-[#0B1A30]">
      <Header />
      <div className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/listing/:id" element={<ListingDetail />} />
            <Route path="/demands" element={<Demands />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/locations" element={<LocationsPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      {!isDashboard && <Footer />}
      <BottomNav />
      <Suspense fallback={null}>
        {searchOpen && <SearchOverlay />}
        {menuOpen && <MenuSheet />}
        {listSpaceOpen && <ListSpaceSheet />}
        {whatsappTarget && <WhatsAppBookingSheet />}
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <MarketplaceProvider>
      <EcosystemProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell />
        </BrowserRouter>
      </EcosystemProvider>
    </MarketplaceProvider>
  );
}
