import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../api/client';

const DEFAULT_CITIES = ['Mumbai', 'Bengaluru', 'Delhi', 'Hyderabad'];

interface LocationContextValue {
  city: string;
  cities: string[];
  setCity: (city: string) => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  const [city, setCityState] = useState<string>(() => localStorage.getItem('cinemax_city') || 'Mumbai');
  const [cities, setCities] = useState<string[]>(DEFAULT_CITIES);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    api
      .getCities()
      .then((res) => {
        if (res.cities?.length) setCities(res.cities);
      })
      .catch(() => {
        // Keep defaults if backend is offline
      });
  }, []);

  const setCity = (next: string) => {
    setCityState(next);
    localStorage.setItem('cinemax_city', next);
    setModalOpen(false);
  };

  return (
    <LocationContext.Provider value={{ city, cities, setCity, modalOpen, setModalOpen }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationCity = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationCity must be used within LocationProvider');
  return ctx;
};
