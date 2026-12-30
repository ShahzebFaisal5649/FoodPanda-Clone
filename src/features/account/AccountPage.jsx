import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { MapPin, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { useAuthStore } from '../auth/store/useAuthStore';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { useAddresses } from './useAddresses';
import { RecoveryCode } from '../auth/RecoveryCode';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';

export const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'];

function Panel({ title, children }) {
  return (
    <section data-reveal="" className="rounded-[26px] border-2 p-5 sm:p-6" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
      <h2 className="text-lg font-bold mb-4">{title}</h2>
      {children}
    </section>
  );
}

export function AccountPage() {
  const { user, setUser } = useAuthStore();
  const city = useLocationStore((s) => s.city);
  const { addresses, add, makeDefault, remove } = useAddresses();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone });
  const [password, setPassword] = useState({ current: '', next: '' });
  const [address, setAddress] = useState({ label: 'Home', city, line: '' });

  const save = useMutation({
    mutationFn: () => api('/me', { method: 'PATCH', body: profile }),
    onSuccess: (d) => { setUser(d.user); toast.success('Profile saved'); },
    onError: (e) => toast.error(e.message),
  });
  const change = useMutation({
    mutationFn: () => api('/me/password', { method: 'POST', body: password }),
    onSuccess: () => { setPassword({ current: '', next: '' }); toast.success('Password changed. Other devices were signed out.'); },
    onError: (e) => toast.error(e.message),
  });

  const [recovery, setRecovery] = useState({ current: '', code: '' });
  const makeCode = useMutation({
    mutationFn: () => api('/me/recovery-code', { method: 'POST', body: { current: recovery.current } }),
    onSuccess: (d) => { setRecovery({ current: '', code: d.recoveryCode }); setUser({ ...user, hasRecovery: true }); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div>
        <h1 className="text-4xl font-extrabold">Account</h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{user.email}</p>
      </div>

      <Panel title="Profile">
        <form className="grid sm:grid-cols-2 gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <Input id="acc-name" label="Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          <Input id="acc-phone" label="Phone" type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="0300 1234567" />
          <Button type="submit" loading={save.isPending} className="sm:col-span-2 justify-self-start">Save profile</Button>
        </form>
      </Panel>

      <Panel title="Saved addresses">
        {addresses.length === 0 && <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>No saved addresses yet. Add one to fill checkout in a tap.</p>}
        <ul className="mb-4">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--color-brand)' }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{a.label}{a.isDefault && <span className="ml-2 text-xs font-semibold" style={{ color: 'var(--color-success)' }}>Default</span>}</p>
                <p className="text-sm truncate" style={{ color: 'var(--color-text-secondary)' }}>{a.line}, {a.city}</p>
              </div>
              {!a.isDefault && <button onClick={() => makeDefault(a.id)} className="text-xs font-semibold underline cursor-pointer">Make default</button>}
              <button aria-label={`Remove ${a.label}`} onClick={() => remove(a.id)} className="p-1 cursor-pointer" style={{ color: 'var(--color-error)' }}><Trash2 className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
        <form className="grid sm:grid-cols-[8rem_10rem_1fr] gap-3 items-end" onSubmit={async (e) => { e.preventDefault(); if (await add(address)) setAddress({ ...address, line: '' }); }}>
          <Input id="addr-label" label="Label" value={address.label} onChange={(e) => setAddress({ ...address, label: e.target.value })} />
          <label className="text-sm font-medium flex flex-col gap-1.5">City
            <select className="admin-input py-2.5" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <Input id="addr-line" label="Street address" value={address.line} onChange={(e) => setAddress({ ...address, line: e.target.value })} placeholder="House, street, area" />
          <Button type="submit" variant="secondary" className="sm:col-span-3 justify-self-start">Add address</Button>
        </form>
      </Panel>

      <Panel title="Password">
        <form className="grid sm:grid-cols-2 gap-4" onSubmit={(e) => { e.preventDefault(); change.mutate(); }}>
          <Input id="pw-current" label="Current password" type="password" autoComplete="current-password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} />
          <Input id="pw-next" label="New password" type="password" autoComplete="new-password" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} />
          <Button type="submit" variant="secondary" loading={change.isPending} className="sm:col-span-2 justify-self-start">Change password</Button>
        </form>
      </Panel>

      <Panel title="Recovery code">
        {recovery.code ? <RecoveryCode code={recovery.code} /> : (
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            {user.hasRecovery ? 'You have a recovery code. Creating a new one stops the old one working.' : 'You have no recovery code yet. Create one so you can reset a forgotten password.'}
          </p>
        )}
        <form className="flex flex-wrap items-end gap-3 mt-4" onSubmit={(e) => { e.preventDefault(); makeCode.mutate(); }}>
          <Input id="rc-current" label="Your password" type="password" autoComplete="current-password" value={recovery.current} onChange={(e) => setRecovery({ ...recovery, current: e.target.value })} />
          <Button type="submit" variant="secondary" loading={makeCode.isPending}>Create new code</Button>
        </form>
      </Panel>
    </div>
  );
}
