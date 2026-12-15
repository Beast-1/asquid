import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiGetListings,
  apiGetPlaces,
  apiGetSavedIds,
  apiToggleSaved,
} from '../lib/api';
import { INITIAL_PROPERTIES } from '../data/sikkimProperties';
import type { PlaceSummary, PropertyListing } from '../types/property';

export type ListSpaceIntent = 'rental' | 'sale';

interface MarketplaceContextValue {
  properties: PropertyListing[];
  places: PlaceSummary[];
  loading: boolean;
  savedIds: string[];
  toggleSaved: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  listSpaceOpen: boolean;
  setListSpaceOpen: (open: boolean) => void;
  listSpaceIntent: ListSpaceIntent;
  openListSpace: (intent?: ListSpaceIntent) => void;
  heroIntroCompleted: boolean;
  markHeroIntroCompleted: () => void;
  whatsappTarget: PropertyListing | null;
  openWhatsAppBooking: (property: PropertyListing) => void;
  closeWhatsAppBooking: () => void;
  refreshMarketplace: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [properties, setProperties] = useState<PropertyListing[]>(INITIAL_PROPERTIES);
  const [places, setPlaces] = useState<PlaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [listSpaceOpen, setListSpaceOpenState] = useState(false);
  const [listSpaceIntent, setListSpaceIntent] = useState<ListSpaceIntent>('rental');
  const [heroIntroCompleted, setHeroIntroCompleted] = useState(false);
  const [whatsappTarget, setWhatsappTarget] = useState<PropertyListing | null>(null);

  const setListSpaceOpen = useCallback((open: boolean) => {
    if (open) setListSpaceIntent('rental');
    setListSpaceOpenState(open);
  }, []);

  const openListSpace = useCallback((intent: ListSpaceIntent = 'rental') => {
    setListSpaceIntent(intent);
    setListSpaceOpenState(true);
  }, []);

  const markHeroIntroCompleted = useCallback(() => {
    setHeroIntroCompleted(true);
  }, []);

  const refreshMarketplace = useCallback(() => {
    setLoading(true);
    Promise.all([apiGetListings(), apiGetPlaces(), apiGetSavedIds()])
      .then(([items, placeRows, saved]) => {
        setProperties(items);
        setPlaces(placeRows);
        setSavedIds(saved);
      })
      .catch(() => {
        setProperties(INITIAL_PROPERTIES);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refreshMarketplace();
  }, [refreshMarketplace]);

  const toggleSaved = useCallback((id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
    apiToggleSaved(id).catch(() => {
      // keep optimistic shortlist synced if offline
    });
  }, []);

  return (
    <MarketplaceContext.Provider
      value={{
        properties,
        places,
        loading,
        savedIds,
        toggleSaved,
        searchOpen,
        setSearchOpen,
        menuOpen,
        setMenuOpen,
        listSpaceOpen,
        setListSpaceOpen,
        listSpaceIntent,
        openListSpace,
        heroIntroCompleted,
        markHeroIntroCompleted,
        whatsappTarget,
        openWhatsAppBooking: (property) => setWhatsappTarget(property),
        closeWhatsAppBooking: () => setWhatsappTarget(null),
        refreshMarketplace,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside MarketplaceProvider');
  }
  return ctx;
}
