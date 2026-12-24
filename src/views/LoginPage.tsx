import { useEffect, useState, type FormEvent } from 'react';
import { FileLock2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { HERO_IMAGE_URL, MediNestLogo } from '../components/Brand';
import { apiRequest, setAuthToken } from '../lib/api';
import type { AuthUser } from '../lib/types';

interface LoginPageProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [roleTab, setRoleTab] = useState<'customer' | 'admin'>('customer');
  const [customerMode, setCustomerMode] = useState<'login' | 'register'>('login');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [adminStatus, setAdminStatus] = useState<{
    needsSetup: boolean;
    envOverrideActive: boolean;
    email: string;
  } | null>(null);
  const [adminName, setAdminName] = useState('Pharmacy Administrator');
  const [adminEmail, setAdminEmail] = useState('admin@shrirammedical.in');
  const [adminPassword, setAdminPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (roleTab === 'admin' && !adminStatus) {
      apiRequest<{ needsSetup: boolean; envOverrideActive: boolean; email: string }>(
        '/auth/admin/status'
      )
        .then((res) => {
          setAdminStatus(res);
          if (res.email) setAdminEmail(res.email);
        })
        .catch(() => undefined);
    }
  }, [roleTab, adminStatus]);

  async function handleCustomerSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload =
        customerMode === 'register'
          ? { fullName, phone, email, password }
          : { email, password };
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        customerMode === 'register' ? '/auth/register' : '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const isSetup = Boolean(adminStatus?.needsSetup);
      const endpoint = isSetup ? '/auth/admin/setup' : '/auth/admin/login';
      const body = isSetup
        ? { fullName: adminName, email: adminEmail, password: adminPassword }
        : { email: adminEmail, password: adminPassword };
      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      {/* Left editorial brand panel */}
      <div className="bg-mn-dark relative hidden overflow-hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <img
          src={HERO_IMAGE_URL}
          alt="Shri Ram Medical And General Stores pharmacy countertop"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-luminosity"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(145deg, rgba(16,185,129,0.78) 0%, rgba(2,132,199,0.74) 48%, rgba(79,70,229,0.88) 100%)',
          }}
        />

        <div className="relative z-10 p-10">
          <div className="inline-flex items-center rounded-xl bg-white/95 px-4 py-2 shadow-sm">
            <MediNestLogo />
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6 p-10 text-white">
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-[#5EEAD4]">
              Shri Ram Medical And General Stores
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight [text-wrap:balance]">
              Trusted pharmacy care in Athani, right at your doorstep.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#E2E8F0]">
              Sign in to browse verified medicines, upload prescriptions securely, track orders, and print official Sale Bills.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-white/20 bg-white/10 p-4 text-[13px] text-[#F1F5F9] backdrop-blur-xs">
            <p className="font-semibold text-white">Store Details</p>
            <p className="text-[12px] leading-relaxed text-[#E2E8F0]">
              RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI
            </p>
            <p className="font-mono text-[12px] text-[#5EEAD4]">
              Phone : 9686200816 · DL No. KA-BG2-299632
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-white/20 pt-5 text-[13px] text-[#E2E8F0]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#5EEAD4] shrink-0" />
              <span>Batch-verified medicines with FEFO expiry rotation</span>
            </div>
            <div className="flex items-center gap-2.5">
              <FileLock2 className="h-4 w-4 text-[#5EEAD4] shrink-0" />
              <span>Private prescription storage with authorized previews</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-[#5EEAD4] shrink-0" />
              <span>Fast delivery & printable Sale Bills</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right login card panel */}
      <div className="bg-mn-hero flex flex-col justify-center px-6 py-12 sm:px-12 lg:col-span-6">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-white/80 bg-white/95 p-8 shadow-[0_20px_50px_-20px_rgba(8,145,178,0.28)] backdrop-blur-sm">
          <div className="mb-8 lg:hidden">
            <MediNestLogo />
            <p className="mt-1.5 text-[11px] leading-snug text-[#475569]">
              RS NO 1222, Plot No 36, Shop No 06, Nalband Complex, Halyal Road Opp IDFC Bank, Athani
            </p>
            <p className="mt-0.5 font-mono text-[11px] font-medium text-[#0D9488]">
              Phone : 9686200816 · DL No. KA-BG2-299632
            </p>
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            {roleTab === 'admin'
              ? adminStatus?.needsSetup
                ? 'Set up admin access'
                : 'Admin sign in'
              : customerMode === 'login'
                ? 'Welcome back'
                : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-[14px] text-[#64748B]">
            {roleTab === 'admin'
              ? adminStatus?.needsSetup
                ? 'Claim your one-time administrator password to lock in access.'
                : 'Authorized pharmacy personnel portal.'
              : customerMode === 'login'
                ? 'Sign in to access Shri Ram Medical And General Stores.'
                : 'Register as a customer to order medicines and upload prescriptions.'}
          </p>

          {/* Role switcher: Customer vs Admin */}
          <div className="mt-6 grid grid-cols-2 rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => {
                setRoleTab('customer');
                setError('');
              }}
              className={`cursor-pointer rounded-md py-2 text-[13px] font-semibold transition-colors ${
                roleTab === 'customer'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleTab('admin');
                setError('');
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-2 text-[13px] font-semibold transition-colors ${
                roleTab === 'admin'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          </div>

          {roleTab === 'customer' ? (
            <form onSubmit={handleCustomerSubmit} className="mt-6 space-y-4">
              {customerMode === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                      Full name
                    </label>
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
                    <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                      Mobile number
                    </label>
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
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                  Email address
                </label>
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
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={customerMode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    customerMode === 'register' ? 'Minimum 8 characters' : 'Enter your password'
                  }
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
                className="bg-mn-brand w-full cursor-pointer rounded-lg py-2.5 text-[14px] font-semibold text-white shadow-sm transition-all hover:shadow-md disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait…'
                  : customerMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>

              <p className="text-center text-[13px] text-[#64748B]">
                {customerMode === 'login' ? (
                  <>
                    New to Shri Ram Medical?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('register');
                        setError('');
                      }}
                      className="cursor-pointer font-semibold text-[#0D9488] hover:underline"
                    >
                      Register as a customer
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('login');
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
          ) : (
            <form onSubmit={handleAdminSubmit} className="mt-6 space-y-4">
              {adminStatus?.needsSetup && (
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                    Full name
                  </label>
                  <input
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                </div>
              )}

              {!adminStatus?.envOverrideActive && (
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                    Admin email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                  {adminStatus?.needsSetup ? 'Choose admin password' : 'Admin password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={adminStatus?.needsSetup ? 8 : 1}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder={
                    adminStatus?.needsSetup ? 'Minimum 8 characters' : 'Enter admin password'
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px] focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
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
                className="bg-mn-dark w-full cursor-pointer rounded-lg py-2.5 text-[14px] font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying…'
                  : adminStatus?.needsSetup
                    ? 'Claim & enter dashboard'
                    : 'Sign in to admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
