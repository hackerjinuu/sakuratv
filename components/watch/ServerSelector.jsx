'use client';
import React from 'react';

/** Server buttons under the player. Servers that failed to load are marked. */
export function ServerSelector({ sources, currentId, failedIds = [], onSelect }) {
  if (!sources.length) return null;
  return (
    <div className="flex gap-2 items-center flex-wrap" role="group" aria-label="Video servers">
      <span className="font-semibold">Servers:</span>
      {sources.map(source => {
        const active = source.id === currentId;
        const failed = failedIds.includes(source.id);
        return (
          <button
            key={source.id}
            type="button"
            onClick={() => onSelect(source.id)}
            aria-pressed={active}
            title={failed ? 'This server did not load. Click to try again.' : undefined}
            className={`px-3 py-1 rounded-md text-sm transition-colors ${active ? 'bg-[#E50914] text-white' : 'bg-gray-800/80 hover:bg-gray-700/80'} ${failed && !active ? 'line-through opacity-60' : ''}`}
          >
            {source.server}{source.quality ? ` · ${source.quality}` : ''}
          </button>
        );
      })}
    </div>
  );
}
