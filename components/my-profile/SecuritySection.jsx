'use client';
import { useEffect, useState } from 'react';
import { ShieldCheck, MailWarning, KeyRound, LogOut } from 'lucide-react';
import { apiJson } from '@/lib/api';
import { useProfileStore } from '@/lib/profileStore';
import { Notice, inputClass, passwordProblem } from '@/components/account/AuthCard';

const smallButton = 'rounded-lg bg-[#E50914] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E50914]/90 disabled:opacity-50';

function EmailStatus() {
  const [me, setMe] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    apiJson('/auth/me').then(data => setMe(data.user || data)).catch(() => {});
  }, []);

  const resend = async () => {
    setBusy(true); setResult(null);
    try {
      const data = await apiJson('/auth/resend-verification', { method: 'POST' });
      setResult({ kind: 'success', message: data.message });
    } catch (err) {
      setResult({ kind: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (!me) return null;
  const verified = me.emailVerified ?? me.isEmailVerified;
  return (
    <div className="rounded-xl border border-gray-800 bg-[#141414] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {verified ? <ShieldCheck className="h-6 w-6 text-green-400" /> : <MailWarning className="h-6 w-6 text-yellow-400" />}
          <div>
            <p className="font-semibold text-white">{verified ? 'Email verified' : 'Email not verified'}</p>
            <p className="text-sm text-gray-400">{me.email}{!verified && ' - verify it to comment and write reviews.'}</p>
          </div>
        </div>
        {!verified && <button onClick={resend} disabled={busy} className={smallButton}>{busy ? 'Sending...' : 'Send verification link'}</button>}
      </div>
      {result && <div className="mt-3"><Notice kind={result.kind}>{result.message}</Notice></div>}
    </div>
  );
}

function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problem = passwordProblem(form.newPassword) || (form.newPassword !== form.confirmPassword ? 'New passwords do not match' : null);
    if (problem) { setResult({ kind: 'error', message: problem }); return; }
    setBusy(true); setResult(null);
    try {
      const data = await apiJson('/auth/change-password', { method: 'PUT', body: JSON.stringify(form) });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setResult({ kind: 'success', message: data.message });
    } catch (err) {
      setResult({ kind: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-gray-800 bg-[#141414] p-5 space-y-3">
      <p className="flex items-center gap-2 font-semibold text-white"><KeyRound className="h-5 w-5 text-gray-400" /> Change password</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <input type="password" aria-label="Current password" placeholder="Current password" autoComplete="current-password" maxLength={128} required value={form.currentPassword} onChange={set('currentPassword')} className={inputClass} disabled={busy} />
        <input type="password" aria-label="New password" placeholder="New password" autoComplete="new-password" maxLength={128} required value={form.newPassword} onChange={set('newPassword')} className={inputClass} disabled={busy} />
        <input type="password" aria-label="Confirm new password" placeholder="Confirm new password" autoComplete="new-password" maxLength={128} required value={form.confirmPassword} onChange={set('confirmPassword')} className={inputClass} disabled={busy} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500">At least 8 characters, with a letter and a number. Other devices will be logged out.</p>
        <button type="submit" disabled={busy} className={smallButton}>{busy ? 'Saving...' : 'Change password'}</button>
      </div>
      {result && <Notice kind={result.kind}>{result.message}</Notice>}
    </form>
  );
}

function LogoutEverywhere() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!window.confirm('Log out on every device, including this one?')) return;
    setBusy(true); setError(null);
    try {
      await useProfileStore.getState().logoutEverywhere();
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-[#141414] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-white">Log out everywhere</p>
          <p className="text-sm text-gray-400">Use this if you logged in on a device you no longer use, or think someone else has your password.</p>
        </div>
        <button onClick={run} disabled={busy} className="flex items-center gap-2 rounded-lg border border-red-700 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-900/40 disabled:opacity-50">
          <LogOut className="h-4 w-4" /> {busy ? 'Logging out...' : 'Log out all devices'}
        </button>
      </div>
      {error && <div className="mt-3"><Notice kind="error">{error}</Notice></div>}
    </div>
  );
}

/** My Profile > Security: email verification, password change, log out everywhere. */
export function SecuritySection() {
  return (
    <section id="security" className="scroll-mt-20 pt-8 space-y-4">
      <h2 className="text-2xl font-bold text-white">Security</h2>
      <EmailStatus />
      <ChangePassword />
      <LogoutEverywhere />
    </section>
  );
}
