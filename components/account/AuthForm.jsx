'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProfileStore } from '@/lib/profileStore';
import { ErrorComponent } from '@/components/StatusComponents';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in / create-account form. Used by the header's login pop-up and by the
 * /login and /signup pages, so all three behave the same.
 *
 * Props:
 *   mode, onModeChange  'login' | 'register', controlled by the parent
 *   onDone(mode)        called after a successful sign-in or sign-up
 *   switchHref          optional link (e.g. "/signup") instead of an in-place mode switch
 */
export function AuthForm({ mode, onModeChange, onDone, switchHref }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, register } = useProfileStore();

  const reset = () => {
    setEmail(''); setPassword(''); setUsername(''); setConfirmPassword('');
    setError(''); setSuccess(''); setIsLoading(false);
    setShowPassword(false); setShowConfirmPassword(false);
  };

  const validate = () => {
    if (mode === 'login') {
      if (!email || !password) return 'Please fill in all fields';
      if (!EMAIL_RE.test(email)) return 'Please enter a valid email address';
      return null;
    }
    if (!username || !email || !password || !confirmPassword) return 'Please fill in all fields';
    if (username.length < 3) return 'Username must be at least 3 characters long';
    if (!EMAIL_RE.test(email)) return 'Please enter a valid email address';
    // Keep in sync with passwordProblem() in sakuratv-backend/utils/helpers.js
    if (password.length < 8) return 'Password must be at least 8 characters long';
    if (password.length > 128) return 'Password must be at most 128 characters long';
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password must contain at least one letter and one number';
    if (password !== confirmPassword) return 'Passwords do not match';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    const problem = validate();
    if (problem) { setError(problem); return; }
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        setSuccess('Login successful! Welcome back.');
      } else {
        await register(username, email, password, confirmPassword);
        setSuccess('Account created! We sent a link to your email: open it to verify your account before commenting.');
      }
      const finishedMode = mode;
      setTimeout(() => { reset(); onDone?.(finishedMode); }, mode === 'login' ? 1200 : 4000);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    reset();
    onModeChange?.(mode === 'login' ? 'register' : 'login');
  };

  if (error) {
    return (
      <div className="py-4">
        <ErrorComponent message={error} onRetry={() => { setError(''); setPassword(''); setConfirmPassword(''); }} />
      </div>
    );
  }
  if (success) {
    return <div role="status" className="text-center text-green-400 text-sm p-3 bg-green-900/20 border border-green-700/50 rounded-md">{success}</div>;
  }

  const switchLabel = mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in';
  const fieldClass = 'bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914]';

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4 w-full pt-2" noValidate>
        {mode === 'register' && (
          <div className="space-y-2">
            <Label htmlFor="auth-username" className="text-gray-300">Username</Label>
            <Input id="auth-username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className={fieldClass} placeholder="Choose a username" required disabled={isLoading} />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="auth-email" className="text-gray-300">Email Address</Label>
          <Input id="auth-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} placeholder="you@example.com" required disabled={isLoading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="auth-password" className="text-gray-300">Password</Label>
          <div className="relative">
            <Input id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className={`${fieldClass} pr-10`} placeholder="••••••••" required disabled={isLoading} />
            <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white" aria-label={showPassword ? 'Hide password' : 'Show password'} disabled={isLoading}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
          {mode === 'login' && (
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm text-gray-300 hover:text-white underline-offset-2 hover:underline">Forgot password?</Link>
            </div>
          )}
        </div>
        {mode === 'register' && (
          <div className="space-y-2">
            <Label htmlFor="auth-confirm" className="text-gray-300">Confirm Password</Label>
            <div className="relative">
              <Input id="auth-confirm" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={`${fieldClass} pr-10`} placeholder="••••••••" required disabled={isLoading} />
              <button type="button" onClick={() => setShowConfirmPassword(v => !v)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white" aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} disabled={isLoading}>{showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
            </div>
          </div>
        )}
        <Button type="submit" className="w-full bg-[#E50914] hover:bg-[#E50914]/90 text-white font-medium py-2.5 disabled:opacity-50" disabled={isLoading}>
          {isLoading
            ? <><Loader2 className="h-5 w-5 animate-spin mr-2" />{mode === 'login' ? 'Signing In...' : 'Creating...'}</>
            : (mode === 'login' ? 'Sign In' : 'Create Account')}
        </Button>
      </form>
      <div className="text-center pt-4">
        {switchHref
          ? <Link href={switchHref} className="font-semibold text-sm text-[#E50914] hover:text-[#E50914]/80">{switchLabel}</Link>
          : <button type="button" onClick={switchMode} className="font-semibold text-sm text-[#E50914] hover:text-[#E50914]/80 disabled:opacity-50" disabled={isLoading}>{switchLabel}</button>}
      </div>
    </>
  );
}
