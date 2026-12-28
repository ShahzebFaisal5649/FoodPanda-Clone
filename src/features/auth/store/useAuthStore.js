import { create } from 'zustand';
import { api } from '../../../shared/services/api';

// The session lives in an HttpOnly cookie; this only mirrors what the server says about it.
export const useAuthStore = create((set) => ({
  user: null,
  ready: false,
  setUser: (user) => set({ user, ready: true }),
  async load() {
    try {
      const { user } = await api('/me');
      set({ user, ready: true });
    } catch {
      set({ ready: true });
    }
  },
  async logout() {
    await api('/signout', { method: 'POST' }).catch(() => {});
    set({ user: null });
  },
}));
