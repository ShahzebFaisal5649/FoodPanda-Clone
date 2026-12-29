import { PhotoBanner } from '../../shared/components/PhotoBanner';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Check, Lock, LockOpen, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { Scene3D } from '../../shared/three/Scene3D';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import { cartTotals } from '../../../shared/pricing';
import { splitShares } from '../../../shared/group';
import { useAuthStore } from '../auth/store/useAuthStore';
import { STAGES } from '../../../shared/tracking';

const loadTable = () => import('../../shared/three/tableScene').then((m) => m.createTableScene);
const STAGE_WORDS = ['placed with the kitchen', 'being cooked', 'picked up', 'on the way', 'delivered'];

export function GroupStartPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  useEffect(() => { document.title = 'Group order | Zestrun'; }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <PhotoBanner photo="together" title="One order, everyone picks." note="Start a group order from any kitchen, send the link round, and each person adds their own dishes. You place it once and see who owes what." className="min-h-[24rem]">
        <Link to="/restaurants" className="btn3d btn-butter mt-6 inline-flex px-6 py-3">Choose a kitchen</Link>
      </PhotoBanner>
      <form className="panel mt-6 p-6 flex flex-wrap gap-3 items-end" onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (/^[A-Z0-9]{10}$/.test(c)) navigate(`/group/${c}`); else toast.error('A group code is ten letters and numbers'); }}>
        <label className="flex-1 min-w-52 text-sm font-bold">Have a code?
          <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={10} className="input-base w-full mt-1 px-4 py-2.5 uppercase tracking-widest" placeholder="Ten characters" />
        </label>
        <Button type="submit">Join group</Button>
      </form>
    </div>
  );
}

export function GroupPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [copied, setCopied] = useState(false);
  const key = ['group', code.toUpperCase()];
  const { data: group, error } = useQuery({ queryKey: key, queryFn: () => api(`/groups/${code}`).then((d) => d.group), refetchInterval: 4000, staleTime: 0, retry: false });
  useEffect(() => { document.title = 'Group order | Zestrun'; }, []);

  async function run(path, method, body) {
    try {
      const data = await api(`/groups/${code}${path}`, { method, body });
      client.setQueryData(key, data.group);
    } catch (e) { toast.error(e.message); }
  }

  if (error) return <EmptyState className="min-h-[60vh] justify-center" title="Group order not found" text={error.message} action="Start a new one" onAction={() => navigate('/restaurants')} />;
  if (!group) return <div className="min-h-[60vh] flex items-center justify-center"><LoadingSpinner size="lg" /></div>;

  const { restaurant: r, lines, isHost } = group;
  const open = group.status === 'open';
  const canEdit = open && (!group.locked || isHost);
  const people = new Map();
  for (const l of lines) {
    const p = people.get(l.userId) || { id: l.userId, name: l.mine ? 'You' : l.person, host: l.userId === group.hostId, subtotal: 0, dishes: 0, lines: [] };
    p.subtotal += (l.price || 0) * l.qty;
    p.dishes += l.qty;
    p.lines.push(l);
    people.set(l.userId, p);
  }
  const totals = cartTotals(lines.filter((l) => l.price != null).map((l) => ({ price: l.price, qty: l.qty })), null, r.deliveryFee);
  const shares = splitShares([...people.values()], totals);
  const link = `${window.location.origin}/group/${group.code}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tag">{open ? (group.locked ? 'Basket locked' : 'Collecting dishes') : group.status === 'ordered' ? 'Ordered' : group.status === 'closed' ? 'Cancelled by the host' : 'Expired'}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold">{isHost ? 'Your' : `${group.hostName}'s`} group order</h1>
          <p className="mt-1 font-semibold" style={{ color: 'var(--color-text-secondary)' }}>{r.name}, {r.city}. Delivery {formatCurrency(r.deliveryFee)}, minimum {formatCurrency(r.minOrder)}.</p>
        </div>
        {open && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip cursor-default tracking-widest" aria-label="Group code">{group.code}</span>
            <Button size="sm" onClick={() => { navigator.clipboard?.writeText(link).then(() => setCopied(true), () => toast.error('Copy the address from your browser instead')); }}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Link copied' : 'Copy invite link'}
            </Button>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 mt-6 items-start">
        <div>
          <div className="rounded-[24px] overflow-hidden" style={{ backgroundColor: '#15100d' }}>
            <Scene3D load={loadTable} update={[...people.values()].map(({ name, lines: added }) => ({ name, dishes: added.flatMap((l) => Array(Math.min(3, l.qty)).fill({ name: l.name, image: l.image })) }))} className="h-72 sm:h-[26rem]"
              label={`A table with ${people.size} plates: ${[...people.values()].map((p) => `${p.name} ${p.dishes} dishes`).join(', ') || 'nothing added yet'}`}
              fallback={<p className="p-8 text-sm font-semibold">{people.size} people have added dishes.</p>} />
          </div>
          <p className="mt-1.5 text-xs" style={{ color: 'var(--color-text-secondary)' }}>One plate per person, showing burgers, fries and noodles as sample 3D scans and other dishes by their menu photo. Drag to turn the table. Scans: <a className="underline" href="/3d/CREDITS.md">CC BY 4.0</a>.</p>
          {group.status === 'ordered' && (
            <div className="panel mt-4 p-5">
              <p className="font-bold">The order is {STAGE_WORDS[STAGES.indexOf(group.stage)] || group.stage}.</p>
              {isHost && group.orderId && <Link to={`/order-tracking/${group.orderId}`} className="font-bold underline" style={{ color: 'var(--color-brand)' }}>Track it</Link>}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {open && canEdit && (
            <Link to={`/restaurant/${r.id}?group=${group.code}`} className="btn3d btn-butter w-full inline-flex items-center justify-center gap-2 py-3"><Plus className="w-5 h-5" />Add your dishes</Link>
          )}
          {!lines.length && <p className="panel p-6 text-sm text-center" style={{ color: 'var(--color-text-secondary)' }}>No dishes yet. Add yours, then send the link round.</p>}
          {[...people.values()].map((p) => (
            <section key={p.id} className="panel p-4 rise">
              <div className="flex justify-between gap-3">
                <h2 className="text-lg font-bold">{p.name}{p.host && <span className="tag ml-2">Host</span>}</h2>
                <span className="font-extrabold">{formatCurrency(p.subtotal)}</span>
              </div>
              <ul className="mt-1">
                {p.lines.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 py-1.5 text-sm">
                    <span className="flex-1 min-w-0">{l.qty}× {l.name}{l.variantLabel !== '-' && <span style={{ color: 'var(--color-text-secondary)' }}> ({l.variantLabel})</span>}{l.price == null && <strong style={{ color: 'var(--color-error)' }}> no longer available</strong>}</span>
                    {canEdit && (l.userId === user.id || isHost) && <button aria-label={`Remove ${l.name}`} onClick={() => run(`/lines/${l.id}`, 'DELETE')} className="p-1 cursor-pointer" style={{ color: 'var(--color-error)' }}><Trash2 className="w-4 h-4" /></button>}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {lines.length > 0 && (
            <section className="block-ink rounded-[24px] p-5">
              <h2 className="text-lg font-bold" style={{ color: '#FFD23F' }}>Who owes what</h2>
              {shares.map((s) => <p key={s.id} className="flex justify-between text-sm py-1"><span>{s.name}</span><span className="font-bold">{formatCurrency(s.owes)}</span></p>)}
              <p className="flex justify-between border-t border-white/20 pt-2 mt-2 font-extrabold"><span>Total</span><span>{formatCurrency(totals.total)}</span></p>
              <p className="text-xs text-white/70 mt-1">Delivery is split evenly. Codes, rewards and a tip are added at checkout.</p>
            </section>
          )}

          {open && isHost && (
            <div className="space-y-2">
              <Button className="w-full" size="lg" disabled={!lines.length || totals.subtotal < r.minOrder} onClick={() => navigate(`/checkout?group=${group.code}`)}>
                {totals.subtotal < r.minOrder && lines.length ? `Add ${formatCurrency(r.minOrder - totals.subtotal)} more` : 'Check out for everyone'}
              </Button>
              <div className="flex justify-between">
                <button className="inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer" onClick={() => run('', 'PATCH', { locked: !group.locked })}>
                  {group.locked ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}{group.locked ? 'Unlock basket' : 'Lock basket'}
                </button>
                <button className="text-sm font-bold cursor-pointer" style={{ color: 'var(--color-error)' }} onClick={() => window.confirm('Cancel this group order for everyone?') && run('', 'PATCH', { close: true })}>Cancel group order</button>
              </div>
            </div>
          )}
          {open && !isHost && <p className="text-sm text-center" style={{ color: 'var(--color-text-secondary)' }}>{group.hostName} places the order when everyone is ready.</p>}
        </div>
      </div>
    </div>
  );
}
