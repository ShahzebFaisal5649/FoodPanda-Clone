import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { Button } from '../../shared/components/Button';
import { REASONS } from '../../../shared/support';

export function ReportProblem({ orderId }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('missing');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/orders/${orderId}/ticket`, { method: 'POST', body: { reason, message } });
      toast.success('Sent. Replies appear under Order help.');
      navigate('/help');
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  if (!open) return <button onClick={() => setOpen(true)} className="chip w-full justify-center">Report a problem with this order</button>;
  return (
    <form onSubmit={submit} className="panel p-5 rise">
      <h2 className="text-lg font-bold">What went wrong?</h2>
      <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Reason">
        {REASONS.map(([key, label]) => <button type="button" key={key} className="chip" aria-pressed={reason === key} onClick={() => setReason(key)}>{label}</button>)}
      </div>
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} rows={3} aria-label="Details" placeholder="Tell the kitchen what happened" className="input-base w-full mt-3 px-4 py-2.5 text-sm" />
      <Button type="submit" className="mt-2" loading={busy} disabled={message.trim().length < 5}>Send to the kitchen</Button>
    </form>
  );
}
