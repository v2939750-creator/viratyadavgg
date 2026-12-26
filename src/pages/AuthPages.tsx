import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';

export function AuthPages({ initialMode }: { initialMode: 'login' | 'register' }) {
  const { setCustomerSession, customerToken, customerUser, navigate, showToast } = useStore();
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'forgot' | 'reset'>(initialMode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [devHint, setDevHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sign in failed');
        setCustomerSession(data.token, data.user);
        showToast(`Welcome back, ${data.user.name}`);
        navigate('/account');
      } else if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        setCustomerSession(data.token, data.user);
        setDevHint(data.devVerifyHint || null);
        setMode('verify');
        showToast('Account created — verify your email');
      } else if (mode === 'verify') {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: verifyCode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Verification failed');
        if (customerUser && customerToken) {
          setCustomerSession(customerToken, { ...customerUser, emailVerified: true });
        }
        showToast('Email verified! You may now explore your account.');
        navigate('/account');
      } else if (mode === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to process request');
        setDevHint(data.devResetHint || null);
        setMode('reset');
        showToast('Verification code dispatched');
      } else if (mode === 'reset') {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: resetCode, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Password reset failed');
        setDevHint(null);
        setPassword('');
        setMode('login');
        showToast('Password updated. Please sign in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailWithSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      if (customerUser && customerToken) {
        setCustomerSession(customerToken, { ...customerUser, emailVerified: true });
      }
      setDevHint(null);
      showToast('Email verified successfully');
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    const res = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (res.ok) {
      setDevHint(data.devVerifyHint || null);
      showToast('Fresh verification code sent');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
      <div className="bg-[#FFFFFF] border border-[#101010]/15 p-8 sm:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">ZEVRN Client Access</p>
          <h1 className="font-display text-3xl text-[#101010]">
            {mode === 'login' && 'Sign In'}
            {mode === 'register' && 'Create Account'}
            {mode === 'verify' && 'Verify Your Email'}
            {mode === 'forgot' && 'Reset Password'}
            {mode === 'reset' && 'Enter Verification Code'}
          </h1>
          <p className="text-xs text-[#292929]/75 pt-1">
            {mode === 'login' && 'Access saved delivery addresses, order history, and your ZEVRN wishlist.'}
            {mode === 'register' && 'Register once for effortless Cash on Delivery checkout and live order tracking.'}
            {mode === 'verify' && `Enter the 6-digit verification code sent to ${email}.`}
          </p>
        </div>

        {devHint && (
          <div className="bg-[#F5F1E8] border border-[#B49A68] p-3 text-xs text-[#101010] font-mono">
            {devHint}
          </div>
        )}

        {error && <div className="bg-[#101010] text-[#F5F1E8] p-3 text-xs">{error}</div>}

        {mode === 'verify' ? (
          <form onSubmit={handleVerifyEmailWithSession} className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#292929]/80 bg-[#F5F1E8] p-3">
              <ShieldCheck className="w-4 h-4 text-[#B49A68] shrink-0" />
              <span>Your account is signed in. Enter the code below to verify your email address.</span>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1.5">6-Digit Verification Code</label>
              <input
                type="text"
                required
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="123456"
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm font-mono tracking-[0.2em] focus:outline-none focus:border-[#101010]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>
            <div className="flex items-center justify-between text-xs pt-2">
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                className="underline text-[#292929] hover:text-[#101010] cursor-pointer"
              >
                Resend Code
              </button>
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="underline text-[#B49A68] cursor-pointer"
              >
                Skip for now →
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Mehra"
                    className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1.5">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
              />
            </div>

            {mode === 'reset' && (
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">6-Digit Code</label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#101010]"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">
                  {mode === 'reset' ? 'New Password (min 6 chars)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[#101010]/20 px-3.5 py-2.5 pr-11 text-sm focus:outline-none focus:border-[#101010]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#292929]/60 hover:text-[#101010] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'forgot'
                ? 'Send Reset Code'
                : 'Update Password'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#101010]/10 flex flex-wrap justify-between gap-2 text-xs text-[#292929]">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('register')} className="underline cursor-pointer">
                Create an account
              </button>
              <button type="button" onClick={() => setMode('forgot')} className="underline cursor-pointer">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="underline cursor-pointer">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
