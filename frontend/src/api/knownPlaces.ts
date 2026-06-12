import apiClient from './client';
import type { KnownPlace } from '../types';

export const knownPlacesApi = {
  list: (): Promise<KnownPlace[]> =>
    apiClient.get('/known-places').then((r) => r.data),

  create: (
    name: string,
    latitude: number,
    longitude: number
  ): Promise<KnownPlace> =>
    apiClient
      .post('/known-places', { name, latitude, longitude })
      .then((r) => r.data),

  rename: (placeId: string, name: string): Promise<KnownPlace> =>
    apiClient
      .patch(`/known-places/${placeId}`, { name })
      .then((r) => r.data),

  delete: (placeId: string): Promise<void> =>
    apiClient.delete(`/known-places/${placeId}`).then(() => undefined),
};
