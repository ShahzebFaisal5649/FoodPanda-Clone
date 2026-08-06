import { useQuery } from '@tanstack/react-query';
import { db } from '../../shared/services/db';
import { delay } from '../../shared/utils/delay';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatDateTime } from '../../shared/utils/formatTime';
import { Shield, User } from 'lucide-react';

async function fetchAllUsers() {
  await delay();
  return db.users.toArray();
}

export function UsersAdmin() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllUsers,
  });

  if (isLoading) {
    return <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black" style={{ color: 'var(--color-text-primary)' }}>Users</h1>
        <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{users.length} registered</span>
      </div>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
              {['User', 'Email', 'Role', 'Joined'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user, idx) => (
              <tr
                key={user.id}
                style={{ borderBottom: idx < users.length - 1 ? '1px solid var(--color-border)' : 'none' }}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ backgroundColor: user.isAdmin ? 'var(--color-brand)' : 'var(--color-bg-tertiary)', color: user.isAdmin ? '#fff' : 'var(--color-text-secondary)' }}
                    >
                      {user.isAdmin ? <Shield className="w-4 h-4" /> : user.name.charAt(0)}
                    </div>
                    <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{user.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{user.email}</td>
                <td className="px-4 py-3">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: user.isAdmin ? 'var(--color-brand-light)' : 'var(--color-bg-secondary)',
                      color: user.isAdmin ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                    }}
                  >
                    {user.isAdmin ? '🛡️ Admin' : '👤 Customer'}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {user.createdAt ? formatDateTime(user.createdAt) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
