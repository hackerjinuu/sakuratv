'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { apiJson } from '@/lib/api';
import { useProfileStore } from '@/lib/profileStore';
import { AuthCard, Notice } from '@/components/account/AuthCard';

function VerifyEmail() {
  const token = useSearchParams().get('token');
  const [state, setState] = useState(token
    ? { status: 'working', message: '' }
    : { status: 'error', message: 'This link is missing its code. Open the link from the email again.' });
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return; // the link works once; don't send it twice
    sent.current = true;
    apiJson('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(data => {
        setState({ status: 'done', message: data.message });
        useProfileStore.getState().updateUser({ isEmailVerified: true });
      })
      .catch(err => setState({ status: 'error', message: err.message }));
  }, [token]);

  return (
    <AuthCard title="Verify your email">
      {state.status === 'working' && <p className="flex items-center gap-2 text-gray-300"><Loader2 className="h-5 w-5 animate-spin" /> Checking your link...</p>}
      {state.status === 'done' && <Notice kind="success">{state.message}</Notice>}
      {state.status === 'error' && <Notice kind="error">{state.message}</Notice>}
      {state.status !== 'working' && (
        <div className="mt-5 flex gap-4 text-sm">
          <Link href="/" className="text-[#E50914] hover:underline">Go to home</Link>
          <Link href="/my-profile" className="text-gray-400 hover:text-white">My Profile</Link>
        </div>
      )}
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={null}><VerifyEmail /></Suspense>;
}
