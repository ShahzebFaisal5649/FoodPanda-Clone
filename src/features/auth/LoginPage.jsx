import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { loginUser } from './authService';
import { useAuthStore } from './store/useAuthStore';
import { useCartStore } from '../cart/store/useCartStore';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';
import { img } from '../../shared/utils/img';
import { Logo } from '../../shared/components/Logo';
import toast from 'react-hot-toast';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const [searchParams] = useSearchParams();
  const next = searchParams.get('next') || '/';
  const { setUser } = useAuthStore();
  const { setCartKey } = useCartStore();
  const navigate = useNavigate();

  const { mutate, isPending } = useMutation({
    mutationFn: () => loginUser(email, password),
    onSuccess: async (user) => {
      setUser(user);
      await useCartStore.getState().setCartKeyAndMerge(user.id);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}! 👋`);
      navigate(next, { replace: true });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  function validate() {
    const errs = {};
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email';
    if (!password) errs.password = 'Password is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (validate()) mutate();
  }

  function fillDemo(isAdmin) {
    if (isAdmin) {
      setEmail('admin@zestrun.demo');
      setPassword('admin123');
    } else {
      setEmail('diner@zestrun.demo');
      setPassword('demo123');
    }
  }

  return (
    <div
      className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--color-bg-secondary)' }}
    >
      <div className="w-full max-w-md lg:max-w-4xl lg:grid lg:grid-cols-2 lg:gap-6 lg:items-stretch">
        <div className="relative hidden lg:block overflow-hidden rounded-3xl" aria-hidden="true">
          <img src={img('dining-hall')} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,transparent 35%,rgba(6,30,28,.92))' }} />
          <p className="absolute bottom-6 left-6 right-6 text-3xl font-extrabold text-white">Good food is waiting.</p>
        </div>
        {/* Card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            backgroundColor: 'var(--color-surface)',
            boxShadow: 'var(--shadow-modal)',
            border: '1px solid var(--color-border)',
          }}
        >
          {/* Top brand strip */}
          <div
            className="px-8 py-6 text-center"
            style={{ background: 'linear-gradient(135deg, var(--color-brand) 0%, #134e4a 100%)' }}
          >
            <div className="flex justify-center mb-3"><Logo size={48} /></div>
            <h1 className="text-xl font-black text-white">Welcome back!</h1>
            <p className="text-sm text-white opacity-80 mt-1">Sign in to your Zestrun account</p>
          </div>

          <div className="px-8 py-6">
            {/* Sample account shortcuts */}
            <div
              className="mb-5 p-3 rounded-xl"
              style={{ backgroundColor: 'var(--color-brand-light)', border: '1px solid var(--color-brand)' }}
            >
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--color-brand)' }}>
                No account? Try a sample one:
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo(false)}
                  className="flex-1 py-1.5 px-3 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity"
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}
                >
                  Ayesha (customer)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo(true)}
                  className="flex-1 py-1.5 px-3 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity"
                  style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}
                >
                  Manager
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="login-email"
                label="Email address"
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); }}
                placeholder="you@example.com"
                leftIcon={Mail}
                error={errors.email}
                autoComplete="email"
              />

              <Input
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                placeholder="Your password"
                leftIcon={Lock}
                error={errors.password}
                autoComplete="current-password"
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="hover:opacity-70 transition-opacity"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <Button
                id="login-submit-btn"
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                loading={isPending}
              >
                Sign In
              </Button>
            </form>

            <p className="text-center text-sm mt-5" style={{ color: 'var(--color-text-secondary)' }}>
              Don't have an account?{' '}
              <Link
                to={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}
                className="font-semibold hover:opacity-80 transition-opacity"
                style={{ color: 'var(--color-brand)' }}
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
