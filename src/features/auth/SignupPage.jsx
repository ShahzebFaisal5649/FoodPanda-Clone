import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ShoppingBag, ChefHat } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { arrive } from './session';
import { SaveCode } from './SaveCode';
import { api } from '../../shared/services/api';
import { safeNext } from './safeNext';
import { AuthLayout } from './AuthLayout';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';

const ROLES = [['customer', ShoppingBag, 'I want to order'], ['partner', ChefHat, 'I run a kitchen']];

export function SignupPage() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('as') === 'partner' ? 'partner' : 'customer');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const { mutate, isPending } = useMutation({
    mutationFn: () => api('/signup', { method: 'POST', body: { ...form, role } }),
    onSuccess: setCreated,
    onError: (e) => setError(e.message),
  });

  async function finish() {
    const user = await arrive(created.user);
    toast.success(`Welcome to Zestrun, ${user.name.split(' ')[0]}`);
    navigate(user.role === 'partner' ? '/admin' : next, { replace: true });
  }

  function submit(e) {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) setError('Enter your name.');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) setError('Enter a valid email address.');
    else if (form.password.length < 8) setError('Use a password with at least 8 characters.');
    else mutate();
  }

  if (created) return <SaveCode code={created.recoveryCode} onDone={finish} />;

  return (
    <AuthLayout photo="biryani-platter" line="Your table, delivered." title="Create your account" note="One account for every device you order from.">
      <div className="grid grid-cols-2 gap-2 mb-5" role="group" aria-label="Account type">
        {ROLES.map(([key, Icon, label]) => (
          <button key={key} type="button" onClick={() => setRole(key)} aria-pressed={role === key} className="press flex items-center justify-center gap-2 rounded-2xl border-2 p-3 text-sm font-semibold cursor-pointer"
            style={{ borderColor: role === key ? 'var(--color-brand)' : 'var(--color-border)', backgroundColor: role === key ? 'var(--color-brand-light)' : 'transparent' }}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input id="signup-name" label="Full name" value={form.name} onChange={set('name')} placeholder="Your name" leftIcon={User} autoComplete="name" />
        <Input id="signup-email" label="Email address" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" leftIcon={Mail} autoComplete="email" />
        <Input id="signup-password" label="Password" type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder="At least 8 characters" leftIcon={Lock} autoComplete="new-password"
          rightElement={<button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} style={{ color: 'var(--color-text-muted)' }}>{show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>} />
        {error && <p role="alert" className="text-sm font-semibold" style={{ color: 'var(--color-error)' }}>{error}</p>}
        <Button id="signup-submit-btn" type="submit" size="lg" className="w-full" loading={isPending}>{role === 'partner' ? 'Create partner account' : 'Create account'}</Button>
      </form>
      <p className="text-center text-sm mt-5" style={{ color: 'var(--color-text-secondary)' }}>
        Already have an account? <Link to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold" style={{ color: 'var(--color-brand)' }}>Log in</Link>
      </p>
    </AuthLayout>
  );
}
