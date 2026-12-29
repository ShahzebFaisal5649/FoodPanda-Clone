import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { api } from '../services/api';
import { formatRelativeTime } from '../utils/formatTime';

export function Notifications() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const client = useQueryClient();
  const { data: list = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api('/notifications').then((d) => d.notifications),
    refetchInterval: 20000,
    staleTime: 0,
  });
  const unread = list.filter((n) => !n.read).length;

  function toggle() {
    setOpen(!open);
    if (!open && unread) api('/notifications/read', { method: 'POST' }).catch(() => {});
    if (open) client.invalidateQueries({ queryKey: ['notifications'] });
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-label={`Notifications, ${unread} unread`} className="relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70" style={{ color: 'var(--color-text-secondary)' }}>
        <Bell className="w-5 h-5" />
        {unread > 0 && <span className="pop absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full flex items-center justify-center text-white font-bold" style={{ fontSize: 10, backgroundColor: 'var(--color-brand-solid)' }}>{unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={toggle} />
          <div className="rise fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-xl overflow-hidden z-20 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-modal)' }}>
            <p className="px-4 py-3 text-sm font-bold border-b" style={{ borderColor: 'var(--color-border)' }}>Notifications</p>
            <ul className="max-h-80 overflow-y-auto">
              {list.map((n) => (
                <li key={n.id}>
                  <button onClick={() => { setOpen(false); if (n.link) navigate(n.link); }} className="w-full text-left px-4 py-3 text-sm cursor-pointer border-b" style={{ borderColor: 'var(--color-border)', backgroundColor: n.read ? 'transparent' : 'var(--color-brand-light)' }}>
                    <span className="block font-semibold">{n.title}</span>
                    <span className="block text-xs" style={{ color: 'var(--color-text-secondary)' }}>{n.body}{n.body && ' · '}{formatRelativeTime(new Date(n.createdAt))}</span>
                  </button>
                </li>
              ))}
              {!list.length && <li className="px-4 py-8 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>Order updates will show up here.</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
