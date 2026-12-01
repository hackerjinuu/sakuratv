'use client';
import Link from 'next/link';

/** Centered card used by the verify-email, forgot-password and reset-password pages. */
export function AuthCard({ title, children }) {
  return (
    <main className="min-h-screen bg-[#0B0B0B] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-[#141414] p-6 sm:p-8 shadow-2xl">
        <Link href="/" className="text-sm text-gray-400 hover:text-white">&larr; SakuraTV</Link>
        <h1 className="mt-3 mb-5 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Notice({ kind = 'info', children }) {
  const styles = {
    info: 'border-gray-700 bg-gray-800/40 text-gray-200',
    success: 'border-green-700 bg-green-900/30 text-green-300',
    error: 'border-red-700 bg-red-900/30 text-red-300',
  };
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${styles[kind]}`}>{children}</div>;
}

export const inputClass = 'w-full rounded-lg border border-gray-600 bg-gray-800/50 px-3 py-2.5 text-white outline-none focus:border-[#E50914] disabled:opacity-60';
export const buttonClass = 'w-full rounded-lg bg-[#E50914] py-2.5 font-semibold text-white hover:bg-[#E50914]/90 disabled:opacity-50';

// Keep in sync with passwordProblem() in sakuratv-backend/utils/helpers.js
export const passwordProblem = (p) => {
  if (p.length < 8) return 'Password must be at least 8 characters long';
  if (p.length > 128) return 'Password must be at most 128 characters long';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Password must contain at least one letter and one number';
  return null;
};
