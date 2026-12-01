'use client';
import { useEffect, useRef, useState } from 'react';
import { Share2, Check, X } from 'lucide-react';
import { shareLink } from '@/lib/share';

/**
 * Share button used across the site. Opens the share sheet on phones and copies
 * the link on computers, then shows a short "Link copied!" bubble.
 *
 * Props:
 *   url        link to share (defaults to the current page)
 *   title      title for the share sheet
 *   text       optional message for the share sheet
 *   className  classes for the button (keeps each page's own look)
 *   iconClassName, label (optional visible text next to the icon)
 */
export default function ShareButton({ url, title, text, className = '', iconClassName = 'w-5 h-5', label }) {
  const [status, setStatus] = useState(null); // 'copied' | 'failed' | null
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async (e) => {
    e.stopPropagation(); // buttons often sit inside clickable cards
    e.preventDefault();
    const result = await shareLink({ url: typeof url === 'function' ? url() : url, title, text });
    if (result === 'copied' || result === 'failed') {
      setStatus(result);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus(null), 2000);
    }
  };

  const Icon = status === 'copied' ? Check : status === 'failed' ? X : Share2;
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={onClick} className={className} title="Share" aria-label={label || 'Share'}>
        <Icon className={iconClassName} />
        {label && <span>{label}</span>}
      </button>
      {status && (
        <span
          role="status"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 whitespace-nowrap rounded-md bg-black/90 px-2.5 py-1 text-xs font-medium text-white shadow-lg pointer-events-none z-50"
        >
          {status === 'copied' ? 'Link copied!' : "Couldn't copy the link"}
        </span>
      )}
    </span>
  );
}
