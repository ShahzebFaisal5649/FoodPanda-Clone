import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/store/useAuthStore';

/**
 * AuthGuard: redirects unauthenticated users to /login?next=<currentPath>
 * After login, the login page reads the `next` param and returns the user to their destination.
 */
export function AuthGuard({ children }) {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  return children;
}
