'use client';
// Moved verbatim from app/watch/page.js.
import React from 'react';
import { RefreshCw } from 'lucide-react';

const ErrorComponent = React.memo(({ message, onRetry }) => (
  <div className="text-center py-10 bg-[#18181B] rounded-lg border border-gray-800">
    <p className="text-red-400 mb-4">{message}</p>
    {onRetry && (
        <button onClick={onRetry} className="bg-[#E50914] hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 mx-auto">
            <RefreshCw className="w-4 h-4" /> Try Again
        </button>
    )}
  </div>
));
ErrorComponent.displayName = 'ErrorComponent';

export { ErrorComponent };
