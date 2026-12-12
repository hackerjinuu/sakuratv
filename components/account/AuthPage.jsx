'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LogIn, UserPlus } from 'lucide-react';
import Header from '@/components/Header';
import { AuthForm } from '@/components/account/AuthForm';
import { useProfileStore } from '@/lib/profileStore';

// Only same-site paths are accepted for ?next=, so a link can't send people to another site.
const safeNext = (value) => (typeof value === 'string' && /^\/(?!\/)[^\s\\]*$/.test(value) ? value : '/');

function AuthPageInner({ initialMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const isLoggedIn = useProfileStore(s => s.isLoggedIn);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isLogin = initialMode === 'login';

  return (
    <div className="bg-[#0B0B0B] min-h-screen text-gray-300">
      <Header />
      <main className="container mx-auto px-4 py-12 flex justify-center">
        <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-[#141414] p-6 sm:p-8 shadow-2xl">
          <h1 className="text-white text-2xl font-bold flex items-center gap-2">
            {isLogin ? <><LogIn className="h-6 w-6 text-[#E50914]" />Sign In</> : <><UserPlus className="h-6 w-6 text-[#E50914]" />Create Account</>}
          </h1>
          <p className="text-gray-400 mt-1 mb-4">
            {isLogin ? 'Welcome back! Sign in to continue.' : 'Join us and start your anime adventure.'}
          </p>
          {mounted && isLoggedIn ? (
            <div className="space-y-4">
              <p className="text-green-400 text-sm">You are signed in.</p>
              <div className="flex gap-3">
                <Link href={next} className="flex-1 text-center rounded-lg bg-[#E50914] py-2.5 font-semibold text-white hover:bg-[#E50914]/90">Continue</Link>
                <Link href="/my-profile" className="flex-1 text-center rounded-lg border border-gray-600 py-2.5 font-semibold text-white hover:bg-gray-800">My profile</Link>
              </div>
            </div>
          ) : (
            <AuthForm
              mode={initialMode}
              switchHref={isLogin ? '/signup' : '/login'}
              onDone={(mode) => router.push(mode === 'login' ? next : '/')}
            />
          )}
        </div>
      </main>
    </div>
  );
}

/** Full-page sign-in (/login) or sign-up (/signup). */
export function AuthPage({ initialMode }) {
  return (
    <Suspense fallback={<div className="bg-[#0B0B0B] min-h-screen" />}>
      <AuthPageInner initialMode={initialMode} />
    </Suspense>
  );
}
