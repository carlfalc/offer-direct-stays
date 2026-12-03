import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface TripDestination {
  city: string;
  country: 'NZ' | 'AU';
  latitude: number;
  longitude: number;
  radius: number; // km
}

export interface TripContextData {
  destination: TripDestination | null;
  checkIn: Date | null;
  checkOut: Date | null;
  adults: number;
  children: number;
  amenities: string[];
  roomPref: string | null; // e.g., 'studio', 'suite', 'family'
  bedPref: string | null; // e.g., 'queen', 'twin', 'king'
  budget: { low: number; high: number } | null;
  currency: 'NZD' | 'AUD';
}

export interface PropertyPriceEstimate {
  low: number;
  high: number;
  p25: number;
  p75: number;
  sampleSize: number;
  currency: 'NZD' | 'AUD';
}

interface TripContextType {
  trip: TripContextData;
  setDestination: (destination: TripDestination | null) => void;
  setCheckIn: (date: Date | null) => void;
  setCheckOut: (date: Date | null) => void;
  setAdults: (count: number) => void;
  setChildren: (count: number) => void;
  setAmenities: (amenities: string[]) => void;
  setRoomPref: (pref: string | null) => void;
  setBedPref: (pref: string | null) => void;
  setBudget: (budget: { low: number; high: number } | null) => void;
  setCurrency: (currency: 'NZD' | 'AUD') => void;
  resetTrip: () => void;
  getNights: () => number;
  // Real price data only — returns null (we never invent a price or range).
  getPropertyPriceEstimate: (propertyId: string) => PropertyPriceEstimate | null;
}

const defaultTrip: TripContextData = {
  destination: null,
  checkIn: null,
  checkOut: null,
  adults: 2,
  children: 0,
  amenities: [],
  roomPref: null,
  bedPref: null,
  budget: null,
  currency: 'NZD',
};

const TripContext = createContext<TripContextType | undefined>(undefined);

export function TripProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState<TripContextData>(defaultTrip);

  const setDestination = (destination: TripDestination | null) => {
    setTrip(prev => ({
      ...prev,
      destination,
      currency: destination?.country === 'AU' ? 'AUD' : 'NZD',
    }));
  };

  const setCheckIn = (date: Date | null) => {
    setTrip(prev => ({ ...prev, checkIn: date }));
  };

  const setCheckOut = (date: Date | null) => {
    setTrip(prev => ({ ...prev, checkOut: date }));
  };

  const setAdults = (count: number) => {
    setTrip(prev => ({ ...prev, adults: Math.max(1, count) }));
  };

  const setChildren = (count: number) => {
    setTrip(prev => ({ ...prev, children: Math.max(0, count) }));
  };

  const setAmenities = (amenities: string[]) => {
    setTrip(prev => ({ ...prev, amenities }));
  };

  const setRoomPref = (pref: string | null) => {
    setTrip(prev => ({ ...prev, roomPref: pref }));
  };

  const setBedPref = (pref: string | null) => {
    setTrip(prev => ({ ...prev, bedPref: pref }));
  };

  const setBudget = (budget: { low: number; high: number } | null) => {
    setTrip(prev => ({ ...prev, budget }));
  };

  const setCurrency = (currency: 'NZD' | 'AUD') => {
    setTrip(prev => ({ ...prev, currency }));
  };

  const resetTrip = () => {
    setTrip(defaultTrip);
  };

  const getNights = () => {
    if (!trip.checkIn || !trip.checkOut) return 1;
    const diff = trip.checkOut.getTime() - trip.checkIn.getTime();
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  // Previously this generated a fake, hash-seeded price range per property.
  // Invented prices are not allowed: there is no market-price data source yet,
  // so this returns null and the UI shows a guide price only where the
  // property's own data has one (guide_min / room avg_rate), else "Make an offer".
  const getPropertyPriceEstimate = (_propertyId: string): PropertyPriceEstimate | null => null;

  return (
    <TripContext.Provider
      value={{
        trip,
        setDestination,
        setCheckIn,
        setCheckOut,
        setAdults,
        setChildren,
        setAmenities,
        setRoomPref,
        setBedPref,
        setBudget,
        setCurrency,
        resetTrip,
        getNights,
        getPropertyPriceEstimate,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  const context = useContext(TripContext);
  if (context === undefined) {
    throw new Error('useTrip must be used within a TripProvider');
  }
  return context;
}
