import { create } from 'zustand';
import type { CarLocation } from '../types';
import { locationsApi } from '../api/locations';

interface LocationState {
  locations: Record<string, CarLocation>;
  fetchLocation: (carId: string) => Promise<CarLocation | null>;
  saveLocation: (
    carId: string,
    latitude: number,
    longitude: number,
    accuracy_meters?: number
  ) => Promise<CarLocation>;
  clearLocation: (carId: string) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  locations: {},

  fetchLocation: async (carId) => {
    try {
      const location = await locationsApi.get(carId);
      set((state) => ({
        locations: { ...state.locations, [carId]: location },
      }));
      return location;
    } catch {
      return null;
    }
  },

  saveLocation: async (carId, latitude, longitude, accuracy_meters) => {
    const location = await locationsApi.save(carId, latitude, longitude, accuracy_meters);
    set((state) => ({
      locations: { ...state.locations, [carId]: location },
    }));
    return location;
  },

  clearLocation: (carId) => {
    set((state) => {
      const next = { ...state.locations };
      delete next[carId];
      return { locations: next };
    });
  },
}));
