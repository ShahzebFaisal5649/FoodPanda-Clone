import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { useAuthStore } from '../auth/store/useAuthStore';

/** Saved addresses of the signed-in account. */
export function useAddresses() {
  const user = useAuthStore((s) => s.user);
  const client = useQueryClient();
  const key = ['addresses', user?.id];
  const { data = [] } = useQuery({ queryKey: key, queryFn: () => api('/addresses').then((d) => d.addresses), enabled: !!user });
  const send = (path, options) => api(path, options).then((d) => { client.setQueryData(key, d.addresses); return true; }, (e) => { toast.error(e.message); return false; });
  return {
    addresses: user ? data : [],
    add: (body) => send('/addresses', { method: 'POST', body }),
    makeDefault: (id) => send(`/addresses/${id}/default`, { method: 'POST' }),
    remove: (id) => send(`/addresses/${id}`, { method: 'DELETE' }),
  };
}
