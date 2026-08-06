import { useEffect } from 'react';
import { seedIfNeeded } from '../services/db';

export function SeedInitializer() {
  useEffect(() => {
    seedIfNeeded().catch(console.error);
  }, []);

  return null;
}
