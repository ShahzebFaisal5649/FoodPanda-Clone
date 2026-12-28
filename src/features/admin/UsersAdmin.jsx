import { useQuery } from '@tanstack/react-query';
import { api } from '../../shared/services/api';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatDateTime } from '../../shared/utils/formatTime';
import { Title, Empty, card } from './parts';

const ROLE = { customer: 'Customer', partner: 'Kitchen partner', admin: 'Admin' };

export function UsersAdmin() {
  const { data: users, error } = useQuery({ queryKey: ['manage', 'users'], queryFn: () => api('/admin/users').then((d) => d.users), staleTime: 0 });
  if (error) return <Empty title="Could not load users" text={error.message} />;
  if (!users) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  return (
    <div className="space-y-4">
      <Title note={`${users.length} accounts`}>Users</Title>
      <ul className="rounded-2xl border" style={card}>
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b last:border-b-0 text-sm" style={{ borderColor: 'var(--color-border)' }}>
            <div className="min-w-0">
              <p className="font-bold">{u.name}</p>
              <p className="truncate" style={{ color: 'var(--color-text-secondary)' }}>{u.email}</p>
            </div>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{ROLE[u.role]} · joined {formatDateTime(u.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
