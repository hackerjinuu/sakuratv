"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/profileStore';

// Icon components for Mail, Twitter, and Instagram
const Mail = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
);
const Twitter = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 4s-.7 2.1-2 3.4c1.6 1.4 3.3 4.4 3.3 4.4s-1.4 1.4-3.3 1.4c-1.4 1.4-2.8 2.8-4.2 4.2-2.8 2.8-7 4.2-7 4.2s-2.8-1.4-4.2-4.2c-1.4-2.8-1.4-7-1.4-7s1.4-1.4 2.8-1.4c1.4-1.4 2.8-2.8 4.2-4.2s4.2-1.4 4.2-1.4L22 4z"></path></svg>
);
const Instagram = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line></svg>
);


// Main App Component
export default function App() {
  // --- STATE MANAGEMENT ---
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const handleSubscribe = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubscribed(false);
    setErrorMessage('');
    setSubmitting(true);
    try {
      const result = await apiRequest('/launch-notifications', {
        method: 'POST', body: JSON.stringify({ email: email.trim() }),
      });
      if (result?.success !== true) throw new Error();
      setSubscribed(true);
      setEmail('');
    } catch {
      setErrorMessage('Could not save your request. Check the email address and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- RENDER ---
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-black text-white overflow-hidden font-sans p-4 sm:p-6 md:p-8">
      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center text-center">
        {/* Logo Placeholder */}
        <div className="mb-8">
          <Link href="/">
            <h1 className="text-5xl sm:text-6xl font-semibold text-center mb-2 text-red-600 hover:text-red-700 transition-colors">
              sakuraTV
            </h1>
          </Link>
          <p className="text-gray-400 mt-1">Your next anime adventure awaits.</p>
        </div>

        {/* Main Heading */}
        <h2 className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-4 tracking-tight">
          This feature is coming soon!
        </h2>
        <p className="max-w-xl sm:max-w-2xl text-base sm:text-lg text-gray-300 mb-10 sm:mb-12">
          Get ready for an unparalleled anime streaming experience. We&apos;re working hard to bring you a universe of stories. Stay tuned for updates and be the first to know when we launch this feature!
        </p>

        {/* Subscription Form */}
        <div className="w-full max-w-md">
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-grow">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    required maxLength={254} disabled={submitting}
                    onChange={(e) => { setSubscribed(false); setErrorMessage(''); setEmail(e.target.value); }}
                    placeholder="your-email@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-gray-900 border border-gray-700 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                    aria-label="Email for notification"
                  />
              </div>
              <button
                type="submit" disabled={submitting}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold py-3 px-6 rounded-md transition-all duration-300 transform hover:scale-105 shadow-lg shadow-red-500/20"
              >
                {submitting ? 'Saving…' : 'Notify Me'}
              </button>
            </form>
            {errorMessage && <p role="alert" className="text-red-400 mt-2 text-sm">{errorMessage}</p>}
            {subscribed && <p role="status" className="text-green-400 mt-2 text-sm">Your launch notification request has been saved.</p>}
        </div>

        {/* Social Media Links & Back Button */}
        <div className="mt-12 flex flex-col sm:flex-row items-center gap-6">
            <div className="flex gap-6">
              <a href="#" aria-label="Twitter" className="text-gray-400 hover:text-white transition-colors"><Twitter className="w-6 h-6" /></a>
              <a href="#" aria-label="Instagram" className="text-gray-400 hover:text-white transition-colors"><Instagram className="w-6 h-6" /></a>
            </div>
            <Link href="/help">
              <button
                className="text-gray-300 hover:text-white font-semibold py-2 px-4 rounded-md transition-all duration-300 hover:bg-gray-800"
              >
                Back to Help
              </button>
            </Link>
        </div>
      </main>
    </div>
  );
}
