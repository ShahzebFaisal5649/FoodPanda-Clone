import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/store/useAuthStore';

/**
 * AdminGuard: only logged-in users with isAdmin === true can access /admin routes.
 * All others are redirected to the homepage.
 */
export function AdminGuard({ children }) {
  const { user } = useAuthStore();

  if (!user || !user.isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}
