import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

interface AuthPageProps {
  onSuccess: () => void;
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const {
    signIn,
    signUp,
    sendPasswordReset,
    updatePassword,
    isRecoveryMode,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(
    isRecoveryMode ? 'reset' : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const activeMode: AuthMode = isRecoveryMode ? 'reset' : mode;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    if (activeMode === 'login') {
      const result = await signIn(email.trim(), password);
      setSubmitting(false);
      if (result.error) {
        setErrorMsg(result.error);
      } else {
        onSuccess();
      }
      return;
    }

    if (activeMode === 'signup') {
      if (password.length < 6) {
        setSubmitting(false);
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      const result = await signUp(fullName, email.trim(), password);
      setSubmitting(false);
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.hasSession) {
        onSuccess();
      } else {
        setSuccessMsg(
          'Account created! Please check your email inbox and click the confirmation link before signing in.'
        );
      }
      return;
    }

    if (activeMode === 'forgot') {
      const result = await sendPasswordReset(email.trim());
      setSubmitting(false);
      if (result.error) {
        setErrorMsg(result.error);
      } else {
        setSuccessMsg(
          'Password reset link sent! Check your email inbox (and spam folder).'
        );
      }
      return;
    }

    if (activeMode === 'reset') {
      if (password.length < 6) {
        setSubmitting(false);
        setErrorMsg('New password must be at least 6 characters long.');
        return;
      }
      const result = await updatePassword(password);
      setSubmitting(false);
      if (result.error) {
        setErrorMsg(result.error);
      } else {
        setSuccessMsg('Password updated! You are now signed in.');
        onSuccess();
      }
    }
  };

  return (
    <section className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-stone-200/80 rounded-2xl p-7 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1.5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-stone-500">
            MANSHALA Account
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
            {activeMode === 'login' && 'Welcome back'}
            {activeMode === 'signup' && 'Create your account'}
            {activeMode === 'forgot' && 'Reset password'}
            {activeMode === 'reset' && 'Choose a new password'}
          </h1>
        </div>

        {(activeMode === 'login' || activeMode === 'signup') && (
          <div className="grid grid-cols-2 p-1 bg-stone-100 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-md transition-colors cursor-pointer ${
                activeMode === 'login'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2 rounded-md transition-colors cursor-pointer ${
                activeMode === 'signup'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 text-xs sm:text-sm bg-rose-50 border border-rose-200 text-rose-800 rounded-lg">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 text-xs sm:text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {activeMode === 'signup' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          )}

          {activeMode !== 'reset' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          )}

          {activeMode !== 'forgot' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700">
                {activeMode === 'reset' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-stone-900 text-white text-sm font-medium rounded-lg hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : activeMode === 'login'
                ? 'Sign In'
                : activeMode === 'signup'
                  ? 'Create Account'
                  : activeMode === 'forgot'
                    ? 'Send Reset Link'
                    : 'Save New Password'}
          </button>
        </form>

        <div className="text-center text-xs text-stone-500 pt-1">
          {activeMode === 'login' && (
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="hover:text-stone-900 underline underline-offset-4 cursor-pointer"
            >
              Forgot your password?
            </button>
          )}
          {activeMode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="hover:text-stone-900 underline underline-offset-4 cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </section>
  );
}