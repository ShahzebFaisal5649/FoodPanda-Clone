import { useState } from 'react';
import { Button } from '../../shared/components/Button';
import { formatRelativeTime } from '../../shared/utils/formatTime';

/** The messages of one help request and the reply box, used by customers and kitchens. */
export function Thread({ ticket, staff, onSend }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  return (
    <>
      <ul className="mt-3 space-y-2">
        {ticket.messages.map((m) => (
          <li key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.fromStaff === staff ? 'ml-auto block-butter' : ''}`} style={m.fromStaff === staff ? undefined : { backgroundColor: 'var(--color-bg-secondary)' }}>
            <p className="break-words">{m.body}</p>
            <p className="text-[11px] mt-0.5 opacity-75">{m.fromStaff ? 'Kitchen team' : ticket.customer}, {formatRelativeTime(m.createdAt)}</p>
          </li>
        ))}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={async (e) => {
        e.preventDefault();
        setSending(true);
        if (await onSend(text.trim())) setText('');
        setSending(false);
      }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Reply" placeholder="Write a reply" className="input-base flex-1 min-w-0 px-4 py-2 text-sm" />
        <Button type="submit" size="sm" loading={sending} disabled={text.trim().length < 2}>Send</Button>
      </form>
    </>
  );
}
