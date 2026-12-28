import { useEffect, useState } from 'react';
import { seedIfNeeded } from '../services/db';
import { LoadingSpinner } from './LoadingSpinner';

/** Renders the app only once the local database has its demo data. */
export function SeedInitializer({ children }) {
  const [state, setState] = useState('loading');

  useEffect(() => {
    seedIfNeeded().then(() => setState('ready'), (err) => { console.error(err); setState('error'); });
  }, []);

  if (state === 'ready') return children;
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center">
      {state === 'loading' ? <LoadingSpinner size="lg" /> : <p>This demo needs browser storage (IndexedDB). Enable it and reload.</p>}
    </div>
  );
}
