'use client';
// Moved verbatim from app/Search/page.js.
import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

// --- UI Components ---
const Toast = ({ message, type = 'info', onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const typeClasses = {
    success: 'bg-green-600 border-green-500',
    error: 'bg-red-600 border-red-500',
    info: 'bg-blue-600 border-blue-500',
  };

  return (
    <div className={`fixed bottom-5 right-5 flex items-center gap-3 p-4 rounded-lg shadow-2xl text-white z-[200] border-l-4 transition-all duration-300 animate-slide-up-fade ${typeClasses[type]}`}>
      {type === 'error' && <AlertCircle className="w-5 h-5" />}
      <span>{message}</span>
    </div>
  );
};

export { Toast };
