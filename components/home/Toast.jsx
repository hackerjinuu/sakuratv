'use client';
// Moved verbatim from app/page.js.
import { useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

// UI Components
// --- IMPROVEMENT: Enhanced Toast with ARIA support and Retry button ---
const Toast = ({ message, type, onDismiss, onRetry }) => {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000); // Increased duration for retriable errors
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const baseClasses = "fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-[150] transition-all duration-300 animate-slide-up-fade flex items-center justify-between gap-4";
  const typeClasses = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
  };

  return (
    <div
      className={`${baseClasses} ${typeClasses[type] || typeClasses.info}`}
      role="alert"
      aria-live="polite" // Makes screen readers announce the toast
    >
      <span>{message}</span>
      {onRetry && type === 'error' && (
        <button onClick={() => { onRetry(); onDismiss(); }} className="p-1 rounded-full hover:bg-white/20 transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export { Toast };
