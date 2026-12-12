'use client';
import { useEffect, useRef } from 'react';
import { RefreshCw, X, AlertCircle } from 'lucide-react';

/**
 * Small message in the bottom-right corner. It closes by itself after
 * `duration` ms, or with its close button.
 *
 * The timer starts once when the toast appears. (It used to restart whenever
 * the page re-rendered, and the home page re-renders every few seconds for
 * the slider, so toasts never closed.)
 */
const Toast = ({ message, type = 'info', onDismiss, onRetry, duration = 4000 }) => {
  const dismissRef = useRef(onDismiss);
  useEffect(() => { dismissRef.current = onDismiss; });

  useEffect(() => {
    const timer = setTimeout(() => dismissRef.current?.(), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  const typeClasses = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
  };

  return (
    <div
      className={`fixed bottom-5 right-5 max-w-[calc(100vw-2.5rem)] p-4 rounded-lg shadow-lg text-white z-[200] animate-slide-up-fade flex items-center gap-3 ${typeClasses[type] || typeClasses.info}`}
      role="alert"
      aria-live="polite"
    >
      {type === 'error' && <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />}
      <span>{message}</span>
      {onRetry && type === 'error' && (
        <button onClick={() => { onRetry(); dismissRef.current?.(); }} className="p-1 rounded-full hover:bg-white/20 transition-colors" aria-label="Try again">
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
      <button onClick={() => dismissRef.current?.()} className="p-1 rounded-full hover:bg-white/20 transition-colors ml-1" aria-label="Close message">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export { Toast };
export default Toast;
