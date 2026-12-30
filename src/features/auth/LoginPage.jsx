import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { signIn } from './session';
import { AuthLayout } from './AuthLayout';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';
import { safeNext } from './safeNext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();

  const { mutate, isPending } = useMutation({
    mutationFn: () => signIn('/signin', { email, password }),
    onSuccess: (user) => {
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      if (!user.hasRecovery) toast('Create a recovery code under Account so you can reset a forgotten password.', { duration: 6000 });
      navigate(next === '/' && user.role !== 'customer' ? '/admin' : next, { replace: true });
    },
    onError: (e) => setError(e.message),
  });

  return (
    <AuthLayout photo="dining-hall" line="Good food is waiting." title="Log in" note="Your orders, addresses and favourites are waiting.">
      <form onSubmit={(e) => { e.preventDefault(); setError(''); if (!email.trim() || !password) setError('Enter your email and password.'); else mutate(); }} className="space-y-4" noValidate>
        <Input id="login-email" label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" leftIcon={Mail} autoComplete="email" />
        <Input id="login-password" label="Password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" leftIcon={Lock} autoComplete="current-password"
          rightElement={<button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} style={{ color: 'var(--color-text-muted)' }}>{show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>} />
        <p className="text-right text-sm"><Link to="/forgot" className="font-semibold" style={{ color: 'var(--color-brand)' }}>Forgot your password?</Link></p>
        {error && <p role="alert" className="text-sm font-semibold" style={{ color: 'var(--color-error)' }}>{error}</p>}
        <Button id="login-submit-btn" type="submit" size="lg" className="w-full" loading={isPending}>Log in</Button>
      </form>
      <p className="text-center text-sm mt-5" style={{ color: 'var(--color-text-secondary)' }}>
        New to Zestrun? <Link to={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold" style={{ color: 'var(--color-brand)' }}>Create an account</Link>
      </p>
    </AuthLayout>
  );
}
