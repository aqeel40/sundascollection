import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { HERO_EDITORIAL_IMAGE } from '../data/catalog';
import type { AuthProvidersInfo } from '../types';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface AuthViewProps {
  providers: AuthProvidersInfo | null;
  initialResetToken?: string | null;
  onClearResetToken?: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => Promise<{ message: string }>;
  onResetPassword: (token: string, newPassword: string) => Promise<{ message: string }>;
  onDemoLogin: () => Promise<void>;
  onStartOAuth: (provider: 'google' | 'apple') => Promise<{ configured: boolean; callbackUrl?: string }>;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthView({
  providers,
  initialResetToken,
  onClearResetToken,
  onLogin,
  onRegister,
  onForgotPassword,
  onResetPassword,
  onDemoLogin,
  onStartOAuth,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialResetToken ? 'reset' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState(initialResetToken || '');
  const [tokenValidInfo, setTokenValidInfo] = useState<{ checked: boolean; valid: boolean; maskedEmail?: string }>({
    checked: false,
    valid: false,
  });
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [oauthSetupNotice, setOauthSetupNotice] = useState<{
    provider: 'google' | 'apple';
    callbackUrl: string;
  } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (initialResetToken) {
      setResetToken(initialResetToken);
      setMode('reset');
      setError('');
      setNotice('');
    }
  }, [initialResetToken]);

  useEffect(() => {
    if (mode !== 'reset' || !resetToken.trim()) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/auth/reset-password/validate?token=${encodeURIComponent(resetToken.trim())}`
        );
        const data = await res.json();
        if (active) {
          setTokenValidInfo({
            checked: true,
            valid: Boolean(data.valid),
            maskedEmail: data.maskedEmail,
          });
        }
      } catch {
        if (active) setTokenValidInfo({ checked: true, valid: false });
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, resetToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else if (mode === 'register') {
        await onRegister(name, email, password);
      } else if (mode === 'forgot') {
        const res = await onForgotPassword(email);
        setNotice(res.message);
      } else if (mode === 'reset') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const res = await onResetPassword(resetToken.trim(), password);
        setNotice(res.message);
        setPassword('');
        setConfirmPassword('');
        onClearResetToken?.();
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthClick = async (provider: 'google' | 'apple') => {
    setError('');
    setNotice('');
    setOauthSetupNotice(null);
    const res = await onStartOAuth(provider);
    if (!res.configured && res.callbackUrl) {
      setOauthSetupNotice({ provider, callbackUrl: res.callbackUrl });
    }
  };

  const copyCallback = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard API may be restricted in headless mode
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-[#ECE7DF] shadow-sm">
        {/* Left Editorial Hero */}
        <div className="lg:col-span-6 relative bg-white min-h-[260px] lg:min-h-[600px] flex flex-col justify-between p-6 sm:p-10">
          <div className="absolute inset-0 pointer-events-none bg-white">
            <SafeImage
              src={HERO_EDITORIAL_IMAGE}
              alt="Sundas Collection editorial portrait"
              objectPosition="66% 18%"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/15" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white/95 to-transparent" />
          </div>

          <div className="relative z-10 space-y-3 max-w-[300px]">
            <BrandLogo size="sm" showTagline />
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#1C1917] leading-[1.06] pt-3 text-balance">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'register' && 'Join Sundas Collection'}
              {mode === 'forgot' && 'Account Recovery'}
              {mode === 'reset' && 'Reset Password'}
            </h1>
            <p className="text-sm font-medium text-[#4A443E]">
              {mode === 'login' && 'Sign in to continue your style journey.'}
              {mode === 'register' && 'Create your account and verify your email to shop globally.'}
              {mode === 'forgot' && 'Enter your account email to receive a secure 15-minute reset link.'}
              {mode === 'reset' && 'Choose a strong new password for your member profile.'}
            </p>
            <div className="w-10 h-[2px] bg-[#9A7445]" />
          </div>

          <div className="relative z-10 pt-6">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#5C564F]">
              SUNDAS COLLECTION .COM
            </p>
          </div>

          <p className="hidden sm:block absolute top-8 right-7 font-script text-2xl text-[#7D5C34] bg-white/80 px-2.5 py-0.5 rounded-full -rotate-6 z-10">
            Style Lives Here
          </p>
        </div>

        {/* Right Authentication Form Sheet */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5 bg-white">
          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setNotice('');
                onClearResetToken?.();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] hover:text-[#1C1917] self-start cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          )}

          {error && (
            <div className="rounded-2xl bg-[#FDF1EE] border border-[#E8C4BA] px-4 py-3 text-xs sm:text-sm text-[#8E3524]">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-2xl bg-[#F3F8F1] border border-[#CBE0C3] px-4 py-3 text-xs sm:text-sm text-[#2E6225] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {oauthSetupNotice && (
            <div className="rounded-2xl bg-[#FAF4EA] border border-[#E2CFAF] p-4 space-y-2 text-xs text-[#5C4324]">
              <div className="flex items-center gap-2 font-semibold text-[#1C1917]">
                <ShieldCheck className="w-4 h-4 text-[#9A7445]" />
                <span>
                  {oauthSetupNotice.provider === 'google' ? 'Google' : 'Apple'} OAuth2 Callback Ready
                </span>
              </div>
              <p>
                Configure{' '}
                <code className="bg-white px-1.5 py-0.5 rounded border border-[#E5DDD1]">
                  {oauthSetupNotice.provider.toUpperCase()}_CLIENT_ID
                </code>{' '}
                and{' '}
                <code className="bg-white px-1.5 py-0.5 rounded border border-[#E5DDD1]">
                  {oauthSetupNotice.provider.toUpperCase()}_CLIENT_SECRET
                </code>{' '}
                in Secrets, and register this callback URI:
              </p>
              <div className="flex items-center gap-2 bg-white rounded-xl border border-[#E5DDD1] px-2.5 py-1.5">
                <code className="text-[11px] truncate flex-1 text-[#1C1917]">
                  {oauthSetupNotice.callbackUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copyCallback(oauthSetupNotice.callbackUrl)}
                  aria-label="Copy callback URL"
                  className="text-[#9A7445] hover:text-[#1C1917] cursor-pointer shrink-0"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <label className="block space-y-1">
                <span className="sr-only">Full Name</span>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border border-[#E8E0D5] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:border-[#9A7445]"
                  />
                </div>
              </label>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <label className="block space-y-1">
                <span className="sr-only">Email Address</span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    aria-label="Email Address"
                    className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border border-[#E8E0D5] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:border-[#9A7445]"
                  />
                </div>
              </label>
            )}

            {mode === 'reset' && (
              <>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#6B655E]">
                    Recovery Token{' '}
                    {tokenValidInfo.checked && tokenValidInfo.valid && tokenValidInfo.maskedEmail && (
                      <span className="text-[#2E6225]">
                        (Verified for {tokenValidInfo.maskedEmail})
                      </span>
                    )}
                    {tokenValidInfo.checked && !tokenValidInfo.valid && resetToken && (
                      <span className="text-[#A34232]">(Invalid or expired token)</span>
                    )}
                  </span>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Paste reset token"
                      aria-label="Recovery token"
                      className="w-full h-12 pl-11 pr-4 rounded-2xl bg-[#FAF9F7] border border-[#E8E0D5] text-xs font-mono text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#9A7445]"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="sr-only">New Password</span>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="New Password (min 8 chars)"
                      aria-label="New Password"
                      className="w-full h-12 pl-11 pr-11 rounded-2xl bg-white border border-[#E8E0D5] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:border-[#9A7445]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="sr-only">Confirm New Password</span>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm New Password"
                      aria-label="Confirm New Password"
                      className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border border-[#E8E0D5] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:border-[#9A7445]"
                    />
                  </div>
                </label>
              </>
            )}

            {(mode === 'login' || mode === 'register') && (
              <label className="block space-y-1">
                <span className="sr-only">Password</span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8C847B] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    aria-label="Password"
                    className="w-full h-12 pl-11 pr-11 rounded-2xl bg-white border border-[#E8E0D5] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:border-[#9A7445]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#1C1917]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-[#9A7445] rounded"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError('');
                    setNotice('');
                  }}
                  className="text-[#9A7445] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-full bg-[#1C1917] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
                      : mode === 'forgot'
                        ? 'Send Reset Link'
                        : 'Update Password'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {mode === 'forgot' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError('');
                    setNotice('');
                  }}
                  className="text-xs text-[#9A7445] hover:underline cursor-pointer"
                >
                  Already have a recovery token? Enter it here →
                </button>
              </div>
            )}
          </form>

          {(mode === 'login' || mode === 'register') && (
            <>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E8E0D5]" />
                <span className="text-[11px] font-medium tracking-[0.15em] text-[#8C847B] uppercase">
                  OR CONTINUE WITH
                </span>
                <div className="h-px flex-1 bg-[#E8E0D5]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleOAuthClick('apple')}
                  className="h-11 px-4 rounded-2xl bg-white border border-[#E8E0D5] hover:border-[#9A7445] flex items-center justify-center gap-2.5 text-xs font-medium text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span>Continue with Apple</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthClick('google')}
                  className="h-11 px-4 rounded-2xl bg-white border border-[#E8E0D5] hover:border-[#9A7445] flex items-center justify-center gap-2.5 text-xs font-medium text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={onDemoLogin}
                  className="w-full h-10 rounded-xl bg-[#F5EFE6] border border-[#E5D7C3] text-xs font-medium text-[#5C4324] hover:bg-[#EDE3D4] transition-colors cursor-pointer"
                >
                  Continue as Demo Gold Member (Sophia Carter)
                </button>
              </div>

              <div className="text-center text-xs text-[#6B655E]">
                {mode === 'login' ? (
                  <>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                        setNotice('');
                      }}
                      className="font-medium text-[#9A7445] hover:underline cursor-pointer"
                    >
                      Create Account →
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                        setNotice('');
                      }}
                      className="font-medium text-[#9A7445] hover:underline cursor-pointer"
                    >
                      Sign In →
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {providers && (
            <p className="text-[11px] text-center text-[#8C847B]">
              OAuth2 PKCE S256 &amp; scrypt credential protection active
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
