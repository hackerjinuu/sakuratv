'use client';
import React from 'react';
import { ChevronDown } from 'lucide-react';

export const TRACK_OPTIONS = [
  { id: 'dub', label: 'Dub' },
  { id: 'sub', label: 'Sub' },
  { id: 'hindi', label: 'Hindi' },
];

/**
 * Server dropdown (with https://ravok.buzz/ prioritized as Main for Hindi Dub)
 * and Dub / Sub / Hindi audio track options underneath.
 */
export function ServerSelector({
  sources = [],
  allSources = [],
  currentId,
  failedIds = [],
  activeTrack,
  onSelect,
  onSelectTrack,
}) {
  const hasAnySources = allSources.length > 0 || sources.length > 0;
  if (!hasAnySources) return null;

  const trackSourceList = allSources.length ? allSources : sources;

  return (
    <div className="space-y-3 w-full">
      {sources.length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor="server-select" className="font-semibold text-gray-300">
            Server:
          </label>
          <div className="relative inline-block min-w-[200px]">
            <select
              id="server-select"
              aria-label="Video server"
              value={currentId || sources[0]?.id || ''}
              onChange={e => onSelect(e.target.value)}
              className="w-full appearance-none bg-gray-800/90 hover:bg-gray-700/80 border border-gray-600 text-white text-sm rounded-md pl-3 pr-9 py-1.5 focus:outline-none focus:border-[#E50914] transition-colors cursor-pointer"
            >
              {sources.map(source => {
                const failed = failedIds.includes(source.id);
                const label = `${source.server}${source.quality ? ` · ${source.quality}` : ''}${failed ? ' (Failed)' : ''}`;
                return (
                  <option key={source.id} value={source.id}>
                    {label}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Audio track">
        <span className="font-semibold text-gray-300 mr-1">Audio:</span>
        {TRACK_OPTIONS.map(option => {
          const count = trackSourceList.filter(s => s.track === option.id).length;
          const active = activeTrack === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectTrack?.(option.id)}
              disabled={count === 0}
              aria-pressed={active}
              title={count === 0 ? `${option.label} is not available for this episode` : `Switch to ${option.label}`}
              className={`px-3.5 py-1 rounded-md text-sm font-medium transition-colors border ${
                active
                  ? 'bg-[#E50914] border-[#E50914] text-white'
                  : 'bg-gray-800/80 border-gray-700 text-gray-200 hover:bg-gray-700/80'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
