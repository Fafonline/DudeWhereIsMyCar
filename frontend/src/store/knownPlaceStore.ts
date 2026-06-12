import { create } from 'zustand';
import type { KnownPlace } from '../types';
import { knownPlacesApi } from '../api/knownPlaces';

interface KnownPlaceState {
  places: KnownPlace[];
  isLoading: boolean;
  fetchPlaces: () => Promise<void>;
  createPlace: (name: string, latitude: number, longitude: number) => Promise<KnownPlace>;
  renamePlace: (placeId: string, name: string) => Promise<KnownPlace>;
  deletePlace: (placeId: string) => Promise<void>;
}

export const useKnownPlaceStore = create<KnownPlaceState>((set) => ({
  places: [],
  isLoading: false,

  fetchPlaces: async () => {
    set({ isLoading: true });
    try {
      const places = await knownPlacesApi.list();
      set({ places, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  createPlace: async (name, latitude, longitude) => {
    const place = await knownPlacesApi.create(name, latitude, longitude);
    set((state) => ({ places: [...state.places, place] }));
    return place;
  },

  renamePlace: async (placeId, name) => {
    const updated = await knownPlacesApi.rename(placeId, name);
    set((state) => ({
      places: state.places.map((p) => (p.id === placeId ? updated : p)),
    }));
    return updated;
  },

  deletePlace: async (placeId) => {
    await knownPlacesApi.delete(placeId);
    set((state) => ({
      places: state.places.filter((p) => p.id !== placeId),
    }));
  },
}));
