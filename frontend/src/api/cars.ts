import apiClient from './client';
import type { Car } from '../types';

export const carsApi = {
  list: (): Promise<Car[]> =>
    apiClient.get('/cars').then((r) => r.data),

  create: (nickname: string, plate_number?: string): Promise<Car> =>
    apiClient
      .post('/cars', { nickname, plate_number: plate_number || null })
      .then((r) => r.data),

  delete: (carId: string): Promise<void> =>
    apiClient.delete(`/cars/${carId}`).then(() => undefined),
};
