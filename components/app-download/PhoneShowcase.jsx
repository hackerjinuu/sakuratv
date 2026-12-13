'use client';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';

/** A screenshot inside a simple phone frame. */
function Phone({ src, alt, className = '', priority = false }) {
  return (
    <div className={`relative rounded-[2.2rem] bg-[#0b0b0d] p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 ${className}`}>
      <div className="relative overflow-hidden rounded-[1.8rem] aspect-[9/20]">
        <Image src={src} alt={alt} fill sizes="(max-width: 768px) 45vw, 260px" className="object-cover" priority={priority} />
      </div>
      <span className="absolute left-1/2 top-3.5 h-1.5 w-14 -translate-x-1/2 rounded-full bg-black/80" aria-hidden />
    </div>
  );
}

/** Three phones, the middle one in front, that float in and drift gently. */
export function PhoneShowcase() {
  const reduce = useReducedMotion();
  const ease = [0.23, 1, 0.32, 1];
  const side = (x, rotate, delay) => ({
    initial: reduce ? false : { opacity: 0, y: 40, x: 0, rotate: 0 },
    animate: { opacity: 1, y: 0, x, rotate },
    transition: { duration: 1.1, ease, delay },
  });

  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[520px]">
      {/* Soft red glow behind the phones */}
      <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E50914]/30 blur-[100px]" aria-hidden />

      <motion.div className="absolute left-1/2 top-10 w-[38%] -translate-x-[115%]" {...side(-10, -8, 0.15)}>
        <Phone src="/app/detail.webp" alt="Anime page in the sakuraTV app" className="opacity-80" />
      </motion.div>
      <motion.div className="absolute left-1/2 top-10 w-[38%] translate-x-[15%]" {...side(10, 8, 0.25)}>
        <Phone src="/app/watch.webp" alt="Watch page in the sakuraTV app" className="opacity-80" />
      </motion.div>
      <motion.div
        className="absolute left-1/2 top-0 z-10 w-[44%] -translate-x-1/2"
        initial={reduce ? false : { opacity: 0, y: 60 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -10, 0] }}
        transition={reduce ? undefined : { opacity: { duration: 0.9, ease }, y: { duration: 6, ease: 'easeInOut', repeat: Infinity, delay: 1 } }}
      >
        <Phone src="/app/home.webp" alt="Home screen of the sakuraTV app" priority />
      </motion.div>
    </div>
  );
}

/** A horizontal strip of all screenshots. */
export function ScreenshotStrip({ shots }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
      {shots.map(s => (
        <figure key={s.src} className="w-[62%] shrink-0 snap-center sm:w-auto">
          <Phone src={s.src} alt={s.alt} />
          <figcaption className="mt-3 text-center text-sm text-gray-400">{s.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
