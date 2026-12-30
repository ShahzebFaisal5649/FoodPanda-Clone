import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../shared/services/api';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatDateTime } from '../../shared/utils/formatTime';
import { Title, Empty, card } from './parts';

const ROLE = { customer: 'Customer', partner: 'Kitchen partner', admin: 'Admin' };

// Addresses stay hidden until asked for, so the list is safe to show on a shared screen.
function Email({ value, name }) {
  const [shown, setShown] = useState(false);
  const [local, domain] = value.split('@');
  return (
    <p className="flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
      <span className="truncate">{shown ? value : `${local.slice(0, 1)}•••@${domain}`}</span>
      <button type="button" className="text-xs font-semibold underline cursor-pointer" aria-label={`${shown ? 'Hide' : 'Show'} email of ${name}`} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
    </p>
  );
}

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
              <Email value={u.email} name={u.name} />
            </div>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{ROLE[u.role]} · joined {formatDateTime(u.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
