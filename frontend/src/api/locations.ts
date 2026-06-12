import apiClient from './client';
import type { CarLocation } from '../types';

export const locationsApi = {
  get: (carId: string): Promise<CarLocation> =>
    apiClient.get(`/cars/${carId}/location`).then((r) => r.data),

  save: (
    carId: string,
    latitude: number,
    longitude: number,
    accuracy_meters?: number
  ): Promise<CarLocation> =>
    apiClient
      .post(`/cars/${carId}/location`, { latitude, longitude, accuracy_meters })
      .then((r) => r.data),

  delete: (carId: string): Promise<void> =>
    apiClient.delete(`/cars/${carId}/location`).then(() => undefined),
};
