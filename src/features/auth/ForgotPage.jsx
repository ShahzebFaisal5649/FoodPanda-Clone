import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, KeyRound } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { arrive } from './session';
import { api } from '../../shared/services/api';
import { AuthLayout } from './AuthLayout';
import { SaveCode } from './SaveCode';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';

export function ForgotPage() {
  const [form, setForm] = useState({ email: '', code: '', password: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const navigate = useNavigate();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const { mutate, isPending } = useMutation({
    mutationFn: () => api('/reset', { method: 'POST', body: form }),
    onSuccess: setDone,
    onError: (e) => setError(e.message),
  });

  async function finish() {
    await arrive(done.user);
    navigate('/', { replace: true });
  }
  if (done) return <SaveCode code={done.recoveryCode} onDone={finish} />;

  return (
    <AuthLayout photo="dining-hall" line="Back to your table." title="Reset your password" note="Use the recovery code you saved for your account.">
      <form onSubmit={(e) => { e.preventDefault(); setError(''); if (!form.email.trim() || !form.code.trim() || form.password.length < 8) setError('Enter your email, recovery code and a new password of at least 8 characters.'); else mutate(); }} className="space-y-4" noValidate>
        <Input id="reset-email" label="Email address" type="email" value={form.email} onChange={set('email')} leftIcon={Mail} autoComplete="email" />
        <Input id="reset-code" label="Recovery code" value={form.code} onChange={set('code')} leftIcon={KeyRound} autoComplete="off" spellCheck="false" />
        <Input id="reset-password" label="New password" type="password" value={form.password} onChange={set('password')} placeholder="At least 8 characters" leftIcon={Lock} autoComplete="new-password" />
        {error && <p role="alert" className="text-sm font-semibold" style={{ color: 'var(--color-error)' }}>{error}</p>}
        <Button id="reset-submit-btn" type="submit" size="lg" className="w-full" loading={isPending}>Set new password</Button>
      </form>
      <p className="text-sm mt-5" style={{ color: 'var(--color-text-secondary)' }}>Zestrun sends no email, so without the code the password cannot be reset. <Link to="/login" className="font-semibold" style={{ color: 'var(--color-brand)' }}>Back to log in</Link></p>
    </AuthLayout>
  );
}
