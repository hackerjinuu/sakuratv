'use client';
// Moved verbatim from app/watch/page.js.
import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

// --- Page Specific Components ---
const EpisodeList = React.memo(({ episodes, selectedEpisode, onEpisodeSelect }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const filteredEpisodes = useMemo(() => {
        if (!searchTerm) return episodes;
        return episodes.filter(ep => ep.episode_number.toString().includes(searchTerm) || (ep.title && ep.title.toLowerCase().includes(searchTerm.toLowerCase())));
    }, [episodes, searchTerm]);

    return (
        <div className="p-4 border-t border-gray-700">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-white">Episodes</h3>
            <div className="relative">
              <input id="search-ep" aria-label="Search episodes" className="bg-gray-900/50 border border-gray-700 text-sm rounded-md pl-8 pr-2 py-1.5 w-36 focus:ring-2 focus:ring-[#E50914] focus:outline-none" type="text" placeholder="Search Ep." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-2">
            {filteredEpisodes.length > 0 ? filteredEpisodes.map((episode) => (
              <button key={episode.episode_number} onClick={() => onEpisodeSelect(episode.episode_number)} className={`w-full text-left p-2.5 rounded-lg cursor-pointer text-sm transition-colors ${selectedEpisode === episode.episode_number ? 'bg-[#E50914] text-white font-semibold' : 'hover:bg-gray-700/50'}`}>
                <span className="font-medium mr-2">Ep {episode.episode_number}:</span> {episode.title || `Episode ${episode.episode_number}`}
              </button>
            )) : <p className="text-gray-400 p-2.5">No episodes found.</p>}
          </div>
        </div>
    );
});
EpisodeList.displayName = 'EpisodeList';

export { EpisodeList };
