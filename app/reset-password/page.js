'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiJson } from '@/lib/api';
import { useProfileStore } from '@/lib/profileStore';
import { AuthCard, Notice, inputClass, buttonClass, passwordProblem } from '@/components/account/AuthCard';

function ResetPassword() {
  const token = useSearchParams().get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const problem = passwordProblem(password) || (password !== confirmPassword ? 'Passwords do not match' : null);
    if (problem) { setResult({ kind: 'error', message: problem }); return; }
    setBusy(true); setResult(null);
    try {
      const data = await apiJson('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password, confirmPassword }) });
      useProfileStore.getState().sessionEnded(); // every session was logged out
      setResult({ kind: 'success', message: data.message || 'Password changed. Please sign in with your new password.', done: true });
    } catch (err) {
      setResult({ kind: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthCard title="Reset password">
        <Notice kind="error">This link is missing its code. Open the link from the email again, or <Link href="/forgot-password" className="underline">request a new one</Link>.</Notice>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      {result?.done ? (
        <>
          <Notice kind="success">{result.message}</Notice>
          <p className="mt-5 text-sm"><Link href="/" className="text-[#E50914] hover:underline">Go to sign in</Link></p>
        </>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="new-password" className="block text-sm text-gray-300">New password</label>
              <input id="new-password" type="password" required maxLength={128} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className={inputClass} disabled={busy} />
            </div>
            <div className="space-y-2">
              <label htmlFor="confirm-password" className="block text-sm text-gray-300">Confirm new password</label>
              <input id="confirm-password" type="password" required maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={inputClass} disabled={busy} />
            </div>
            <p className="text-xs text-gray-500">At least 8 characters, with a letter and a number. This logs you out on every device.</p>
            <button type="submit" className={buttonClass} disabled={busy}>{busy ? 'Saving...' : 'Change password'}</button>
          </form>
          {result && (
            <div className="mt-4">
              <Notice kind={result.kind}>
                {result.message}{' '}
                {result.kind === 'error' && /expired|invalid/i.test(result.message) && <Link href="/forgot-password" className="underline">Request a new link</Link>}
              </Notice>
            </div>
          )}
        </>
      )}
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={null}><ResetPassword /></Suspense>;
}
