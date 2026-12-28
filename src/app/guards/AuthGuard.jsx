import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/store/useAuthStore';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';

export function AuthGuard({ children, staff }) {
  const { user, ready } = useAuthStore();
  const location = useLocation();

  if (!ready) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  // The server enforces roles; this only keeps people out of screens that would be empty for them.
  if (staff && user.role === 'customer') return <Navigate to="/" replace />;
  return children;
}
