import Link from 'next/link';
import { Download, Github, Bell, LayoutGrid, Zap, PlayCircle, Smartphone, ShieldCheck, Tablet, Apple } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { PhoneShowcase, ScreenshotStrip } from '@/components/app-download/PhoneShowcase';
import { getLatestAppRelease, APP_REPO_URL, RELEASES_URL } from '@/lib/appRelease';

// Refresh the version and size from GitHub at most once an hour.
export const revalidate = 3600;

/** The sakura blossom from the app icon. */
function Blossom({ className }) {
  const petal = 'M54,54 C46,46 44,36 50,30 C52,28 53,31 54,33 C55,31 56,28 58,30 C64,36 62,46 54,54 Z';
  return (
    <svg viewBox="26 26 56 56" className={className} aria-hidden>
      {[0, 72, 144, 216, 288].map(r => (
        <path key={r} d={petal} fill="currentColor" transform={`rotate(${r} 54 54)`} />
      ))}
      <circle cx="54" cy="54" r="3.2" fill="#0b0b0d" />
    </svg>
  );
}

const FEATURES = [
  { icon: Zap, title: 'Native and smooth', text: 'Built with Kotlin and Jetpack Compose, not a web page in a box. Scrolls at your screen\'s full refresh rate.' },
  { icon: Bell, title: 'New-episode alerts', text: 'Get a notification when a show in your list airs a new episode, and jump straight to it.' },
  { icon: LayoutGrid, title: '"Airing today" widget', text: 'See the day\'s popular episodes and their air times right on your home screen.' },
  { icon: PlayCircle, title: 'Pick up where you left off', text: 'Continue watching from the exact episode, with progress on every episode you\'ve started.' },
  { icon: Tablet, title: 'Made for every screen', text: 'Two-column layouts on tablets and in landscape, plus picture-in-picture while you browse.' },
  { icon: ShieldCheck, title: 'Your account, everywhere', text: 'Same login, watchlist, likes and history as the website, kept in sync.' },
];

const SHOTS = [
  { src: '/app/home.webp', alt: 'sakuraTV app home screen', caption: 'Home' },
  { src: '/app/detail.webp', alt: 'sakuraTV app anime page', caption: 'Anime page' },
  { src: '/app/watch.webp', alt: 'sakuraTV app watch page', caption: 'Watch' },
  { src: '/app/explore.webp', alt: 'sakuraTV app explore page', caption: 'Explore' },
];

const STEPS = [
  { title: 'Download the APK', text: 'Tap the download button on your Android phone.' },
  { title: 'Allow the install', text: 'If Android asks, let your browser install apps from this source. You only do this once.' },
  { title: 'Open and sign in', text: 'Open sakuraTV and log in with your existing account, or browse without one.' },
];

export default async function AppDownloadPage() {
  const release = await getLatestAppRelease();
  const released = release.publishedAt
    ? new Date(release.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  const DownloadButton = ({ className = '' }) => (
    <a
      href={release.url}
      className={`group inline-flex items-center justify-center gap-3 rounded-xl bg-[#E50914] px-7 py-4 text-base font-semibold text-white shadow-[0_10px_40px_-10px_rgba(229,9,20,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f6121d] hover:shadow-[0_16px_50px_-12px_rgba(229,9,20,0.9)] active:translate-y-0 ${className}`}
    >
      <Download className="h-5 w-5 transition-transform duration-300 group-hover:translate-y-0.5" />
      Download for Android
    </a>
  );

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white">
      <Header />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,9,20,0.18),transparent_60%)]" aria-hidden />
          <div className="container relative mx-auto grid items-center gap-12 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-2 md:pt-20 lg:px-8">
            <div className="text-center md:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E50914]/40 bg-[#E50914]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#ff4d55]">
                <Smartphone className="h-3.5 w-3.5" /> Now on Android
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                <span className="text-[#E50914]">sakuraTV</span>
                <br />in your pocket.
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-lg text-gray-300 md:mx-0">
                The whole sakuraTV library in a fast, native app, with new-episode alerts and an &ldquo;Airing today&rdquo; widget. Free, no ads from us.
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:justify-start">
                <DownloadButton />
                <a
                  href={APP_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-4 text-sm font-medium text-gray-200 transition-colors hover:border-white/30 hover:bg-white/5"
                >
                  <Github className="h-4 w-4" /> View on GitHub
                </a>
              </div>

              <p className="mt-4 text-sm text-gray-400">
                Version {release.version} · {release.sizeMb} MB · Android 8.0 or newer{released ? ` · Released ${released}` : ''}
              </p>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-gray-500 md:justify-start">
                <Apple className="h-3.5 w-3.5" /> On iPhone? Open sakuraTV in Safari and tap Share → Add to Home Screen.
              </p>
            </div>

            <PhoneShowcase />
          </div>
        </section>

        {/* Features */}
        <section className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Everything you love, faster</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-gray-400">Designed from scratch for your phone, with calm, cinematic motion.</p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="group rounded-2xl border border-white/[0.06] bg-[#141417] p-6 transition-colors duration-300 hover:border-[#E50914]/40 hover:bg-[#18181c]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E50914]/12 text-[#ff4d55] transition-transform duration-300 group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-400">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Screenshots */}
        <section className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">A look inside</h2>
          <div className="mt-12">
            <ScreenshotStrip shots={SHOTS} />
          </div>
        </section>

        {/* How to install */}
        <section className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Install in a minute</h2>
          <ol className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="relative rounded-2xl border border-white/[0.06] bg-[#141417] p-6">
                <span className="text-4xl font-extrabold text-[#E50914]/80">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-400">{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-6 max-w-2xl text-center text-xs text-gray-500">
            The app is installed directly, not from the Play Store. Updates are published on our{' '}
            <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="text-gray-300 underline-offset-2 hover:underline">GitHub releases page</a>.
          </p>
        </section>

        {/* Final call to action */}
        <section className="container mx-auto px-4 pb-8 pt-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#E50914]/25 bg-gradient-to-br from-[#2a0a0d] via-[#141417] to-[#0b0b0d] px-6 py-14 text-center">
            <Blossom className="mx-auto h-14 w-14 text-[#E50914] motion-safe:animate-[spin_14s_linear_infinite]" />
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Ready when you are</h2>
            <p className="mx-auto mt-3 max-w-md text-gray-300">Free to download. Sign in with your sakuraTV account and pick up right where you left off.</p>
            <DownloadButton className="mt-8" />
            <p className="mt-4 text-sm text-gray-400">
              Prefer the browser? <Link href="/" className="text-white underline-offset-2 hover:underline">Keep watching on the web</Link>
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
