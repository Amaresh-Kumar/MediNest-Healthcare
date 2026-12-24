import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { AuthUser } from '../lib/types';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({ initialMode = 'login', onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload =
        mode === 'register'
          ? { fullName, phone, email, password }
          : { email, password };
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        mode === 'register' ? '/auth/register' : '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {mode === 'login' ? 'Sign in to Shri Ram Medical' : 'Create customer account'}
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              {mode === 'login'
                ? 'Access orders, prescriptions, saved addresses, and invoices.'
                : 'Register to order medicines, upload prescriptions, and track deliveries.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label="Close sign in dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-lg bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`cursor-pointer rounded-md py-1.5 text-[13px] font-medium transition-colors ${
              mode === 'login' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`cursor-pointer rounded-md py-1.5 text-[13px] font-medium transition-colors ${
              mode === 'register' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">Full name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">Mobile number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#334155]">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#334155]">Password</label>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
              className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-lg bg-[#0D9488] py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>

          <p className="text-center text-[13px] text-[#64748B]">
            {mode === 'login' ? (
              <>
                New to Shri Ram Medical?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="cursor-pointer font-semibold text-[#0D9488] hover:underline"
                >
                  Register first
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="cursor-pointer font-semibold text-[#0D9488] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
