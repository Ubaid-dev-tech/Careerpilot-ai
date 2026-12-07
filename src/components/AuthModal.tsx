'use client';

import React, { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'signup';
  initialError?: string | null;
  initialInfo?: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  initialError = null,
  initialInfo = null,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(initialError);
      setInfoMsg(initialInfo);
      setOtpStep(false);
      setOtpCode('');
    }
  }, [isOpen, initialMode, initialError, initialInfo]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    const timeoutId = window.setTimeout(() => {
      setGoogleLoading(false);
      setError(
        'Google sign-in did not redirect in time. Please check your Google OAuth settings and try again.'
      );
    }, 10000);

    try {
      const authMode = mode === 'signup' ? 'signup' : 'signin';
      document.cookie = `auth_mode=${authMode}; path=/; max-age=300; SameSite=Lax`;
      await signIn('google', { callbackUrl: '/' });
    } catch {
      window.clearTimeout(timeoutId);
      setError('Failed to start Google sign-in. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === 'signup') {
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email: normalizedEmail, password }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          throw new Error(regData.error || 'Failed to create account.');
        }

        if (regData.requiresVerification) {
          setOtpStep(true);
          setOtpCode('');
          setInfoMsg(
            regData.message ||
              'A 6-digit verification code has been sent to your email.'
          );
          setLoading(false);
          return;
        }
        return;
      }

      const result = await signIn('credentials', {
        redirect: false,
        email: normalizedEmail,
        password,
      });

      if (result?.error) {
        throw new Error(result.error);
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const verifyRes = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          code: otpCode.trim(),
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || 'Invalid verification code.');
      }

      const loginResult = await signIn('credentials', {
        redirect: false,
        email: normalizedEmail,
        password,
      });

      if (loginResult?.error) {
        throw new Error(loginResult.error);
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Verification failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError(null);
    setInfoMsg(null);
    setResending(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email: normalizedEmail, password }),
      });
      const regData = await regRes.json();
      if (!regRes.ok) {
        throw new Error(regData.error || 'Failed to resend verification code.');
      }
      setInfoMsg('A fresh 6-digit verification code has been sent to your email.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to resend verification code.'
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-[95vw] max-w-md max-h-[90dvh] overflow-y-auto bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-xl p-5 sm:p-7 flex flex-col gap-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
        >
          <span className="material-symbols-outlined text-body-lg">close</span>
        </button>

        <div className="flex flex-col gap-1 pr-8">
          <h2
            id="auth-modal-title"
            className="font-headline text-headline-md text-[#0F172A]"
          >
            {otpStep
              ? 'Verify Your Email'
              : mode === 'login'
              ? 'Sign in to CareerPilot AI'
              : 'Create your CareerPilot account'}
          </h2>
          <p className="font-body text-body-md text-slate-600">
            {otpStep
              ? `Enter the 6-digit verification code sent to ${email.trim().toLowerCase()}.`
              : 'Save your ATS diagnostics and revisit past CV reports anytime.'}
          </p>
        </div>

        {!otpStep && (
          <>
            {/* Continue with Google */}
            <button
              type="button"
              disabled={googleLoading || loading}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] font-body text-label-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {googleLoading
                  ? 'Connecting to Google...'
                  : mode === 'signup'
                  ? 'Sign Up with Google'
                  : 'Continue with Google'}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="font-body text-label-md text-slate-400">
                or continue with email
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg font-body text-label-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-2 rounded-lg font-body text-label-md transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Sign Up
              </button>
            </div>
          </>
        )}

        {infoMsg && (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2.5 rounded-xl font-body text-body-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-body-md shrink-0">
              mark_email_read
            </span>
            <span>{infoMsg}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-800 px-3.5 py-2.5 rounded-xl font-body text-body-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-body-md shrink-0">
              error
            </span>
            <span>{error}</span>
          </div>
        )}

        {otpStep ? (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-otp"
                className="font-body text-label-md text-slate-700"
              >
                Enter 6-Digit Verification Code
              </label>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="123456"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] font-mono text-headline-sm tracking-[0.4em] text-center text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || resending || otpCode.length !== 6}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-body text-label-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Create Account'}
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={loading || resending}
                onClick={handleResendCode}
                className="font-body text-body-sm font-semibold text-[#10B981] hover:text-emerald-700 cursor-pointer disabled:opacity-60"
              >
                {resending ? 'Resending...' : 'Resend Code'}
              </button>
              <button
                type="button"
                disabled={loading || resending}
                onClick={() => {
                  setOtpStep(false);
                  setError(null);
                  setInfoMsg(null);
                }}
                className="font-body text-body-sm text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                Back to Sign Up
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {mode === 'signup' && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="auth-name"
                  className="font-body text-label-md text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Hamza Tariq"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-email"
                className="font-body text-label-md text-slate-700"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-password"
                className="font-body text-label-md text-slate-700"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'signup' ? 'At least 6 characters' : 'Enter password'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="mt-1 w-full py-2.5 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-body text-label-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Sending verification code...'
                : mode === 'login'
                ? 'Sign In with Email'
                : 'Sign Up with Email'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
