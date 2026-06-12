import { create } from 'zustand';
import type { Car } from '../types';
import { carsApi } from '../api/cars';

interface CarState {
  cars: Car[];
  isLoading: boolean;
  error: string | null;
  fetchCars: () => Promise<void>;
  addCar: (nickname: string, plate_number?: string) => Promise<Car>;
  deleteCar: (carId: string) => Promise<void>;
}

export const useCarStore = create<CarState>((set, get) => ({
  cars: [],
  isLoading: false,
  error: null,

  fetchCars: async () => {
    set({ isLoading: true, error: null });
    try {
      const cars = await carsApi.list();
      set({ cars, isLoading: false });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { detail?: string } } })
        ?.response?.data?.detail ?? 'Failed to load cars';
      set({ error: message, isLoading: false });
    }
  },

  addCar: async (nickname, plate_number) => {
    const car = await carsApi.create(nickname, plate_number);
    set((state) => ({ cars: [...state.cars, car] }));
    return car;
  },

  deleteCar: async (carId) => {
    await carsApi.delete(carId);
    set((state) => ({
      cars: state.cars.filter((c) => c.id !== carId),
    }));
  },
}));
