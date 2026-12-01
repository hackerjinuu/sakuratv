'use client';
import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '@/lib/api';
import { AuthCard, Notice, inputClass, buttonClass } from '@/components/account/AuthCard';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setResult(null);
    try {
      const data = await apiJson('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
      setResult({ kind: 'success', message: data.message });
    } catch (err) {
      setResult({ kind: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Forgot your password?">
      <p className="mb-4 text-sm text-gray-400">Enter your account email and we&apos;ll send you a link to choose a new password.</p>
      <form onSubmit={submit} className="space-y-4">
        <label htmlFor="email" className="block text-sm text-gray-300">Email address</label>
        <input id="email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" disabled={busy} />
        <button type="submit" className={buttonClass} disabled={busy || !email.trim()}>{busy ? 'Sending...' : 'Send reset link'}</button>
      </form>
      {result && <div className="mt-4"><Notice kind={result.kind}>{result.message}</Notice></div>}
      <p className="mt-5 text-sm text-gray-400">Remembered it? <Link href="/" className="text-[#E50914] hover:underline">Back to sign in</Link></p>
    </AuthCard>
  );
}
