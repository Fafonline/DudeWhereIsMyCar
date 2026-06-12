import apiClient from './client';
import type { User } from '../types';

export const authApi = {
  signout: (): Promise<void> =>
    apiClient.post('/auth/signout').then(() => undefined),

  getMe: (): Promise<User> =>
    apiClient.get('/users/me').then((r) => r.data),
};
