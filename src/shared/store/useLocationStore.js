import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Stores the user's selected delivery address
export const useLocationStore = create(
  persist(
    (set) => ({
      city: 'Islamabad',
      address: 'Blue Area, Islamabad',

      setLocation(city, address) {
        set({ city, address });
      },
    }),
    {
      name: 'zr-location',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
