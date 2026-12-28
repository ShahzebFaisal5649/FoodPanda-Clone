import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { signupUser } from './authService';
import { useAuthStore } from './store/useAuthStore';
import { useCartStore } from '../cart/store/useCartStore';
import { Input } from '../../shared/components/Input';
import { Button } from '../../shared/components/Button';
import { img } from '../../shared/utils/img';
import { Logo } from '../../shared/components/Logo';
import toast from 'react-hot-toast';

export function SignupPage() {
  const [name, setName] = useState('');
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
    mutationFn: () => signupUser(name, email, password),
    onSuccess: async (user) => {
      setUser(user);
      await useCartStore.getState().setCartKeyAndMerge(user.id);
      toast.success(`Welcome to Zestrun, ${user.name.split(' ')[0]}! 🎉`);
      navigate(next, { replace: true });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  function validate() {
    const errs = {};
    if (!name.trim() || name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (validate()) mutate();
  }

  return (
    <div
      className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--color-bg-secondary)' }}
    >
      <div className="w-full max-w-md lg:max-w-4xl lg:grid lg:grid-cols-2 lg:gap-6 lg:items-stretch">
        <div className="relative hidden lg:block overflow-hidden rounded-3xl" aria-hidden="true">
          <img src={img('biryani-platter')} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,transparent 35%,rgba(6,30,28,.92))' }} />
          <p className="absolute bottom-6 left-6 right-6 text-3xl font-extrabold text-white">Your table, delivered.</p>
        </div>
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            backgroundColor: 'var(--color-surface)',
            boxShadow: 'var(--shadow-modal)',
            border: '1px solid var(--color-border)',
          }}
        >
          {/* Brand header */}
          <div
            className="px-8 py-6 text-center"
            style={{ background: 'linear-gradient(135deg, var(--color-brand) 0%, #134e4a 100%)' }}
          >
            <div className="flex justify-center mb-3"><Logo size={48} /></div>
            <h1 className="text-xl font-black text-white">Create your account</h1>
            <p className="text-sm text-white opacity-80 mt-1">Local demo account, stored only in this browser</p>
          </div>

          <div className="px-8 py-6">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                id="signup-name"
                label="Full name"
                type="text"
                value={name}
                onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: '' })); }}
                placeholder="Ahmed Khan"
                leftIcon={User}
                error={errors.name}
                autoComplete="name"
              />

              <Input
                id="signup-email"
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
                id="signup-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                placeholder="Min. 6 characters"
                leftIcon={Lock}
                error={errors.password}
                autoComplete="new-password"
                helpText="Must be at least 6 characters"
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
                id="signup-submit-btn"
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                loading={isPending}
              >
                Create Account
              </Button>
            </form>

            <p className="text-xs text-center mt-4" style={{ color: 'var(--color-text-muted)' }}>
              By signing up, you agree to our Terms of Service and Privacy Policy.
            </p>

            <p className="text-center text-sm mt-4" style={{ color: 'var(--color-text-secondary)' }}>
              Already have an account?{' '}
              <Link
                to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}
                className="font-semibold hover:opacity-80 transition-opacity"
                style={{ color: 'var(--color-brand)' }}
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
