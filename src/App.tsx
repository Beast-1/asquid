/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { EcosystemProvider } from './context/EcosystemContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BottomNav } from './components/BottomNav';
import { SearchOverlay } from './components/market/SearchOverlay';
import { MenuSheet } from './components/market/MenuSheet';
import { ListSpaceSheet } from './components/market/ListSpaceSheet';
import { WhatsAppBookingSheet } from './components/market/WhatsAppBookingSheet';
import { Home } from './pages/Home';
import { Explore } from './pages/Explore';
import { ListingDetail } from './pages/ListingDetail';
import { Demands } from './pages/Demands';
import { Saved } from './pages/Saved';
import { LocationsPage } from './pages/LocationsPage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { DashboardPage } from './pages/dashboard/DashboardPage';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isDashboard = pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF7] text-[#0B1A30]">
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/listing/:id" element={<ListingDetail />} />
          <Route path="/demands" element={<Demands />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isDashboard && <Footer />}
      <BottomNav />
      <SearchOverlay />
      <MenuSheet />
      <ListSpaceSheet />
      <WhatsAppBookingSheet />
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
