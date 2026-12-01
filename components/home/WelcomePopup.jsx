'use client';
// Moved verbatim from app/page.js.
import { useRef } from 'react';
import { Tv, Film, Sparkles, Clapperboard } from 'lucide-react';
import { useClickOutside } from './shared';

// --- IMPROVEMENT: Welcome Popup with "Don't show again" functionality ---
const WelcomePopup = ({ onClose, onDontShowAgain }) => {
  const popupRef = useRef(null);
  useClickOutside(popupRef, onClose);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] transition-opacity duration-300 animate-fade-in grid place-items-center p-4">
      <div
        ref={popupRef}
        className="w-full max-w-sm bg-gradient-to-br from-[#1c1c1f] to-[#121212] border border-gray-700/50 rounded-xl shadow-2xl text-center max-h-[90vh] overflow-y-auto animate-slide-up-fade p-6"
      >
        <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto mb-3 sm:mb-4 bg-[#E50914]/20 rounded-full flex items-center justify-center border-2 border-[#E50914]">
          <Tv className="w-6 h-6 sm:w-7 sm:h-7 text-[#E50914]" />
        </div>
        
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white mb-2">Welcome to sakuraTV!</h2>
        <p className="text-gray-400 mb-4 sm:mb-6 text-xs sm:text-sm">Your ultimate destination for Hindi-dubbed anime. Here&apos;s what we offer:</p>
        
        <ul className="space-y-3 sm:space-y-4 text-left mb-6 sm:mb-8">
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Film className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">Vast Hindi-Dubbed Library</h4><p className="text-gray-400 text-xs sm:text-sm">Explore thousands of episodes and movies in Hindi.</p></div></li>
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Clapperboard className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">Full HD Streaming</h4><p className="text-gray-400 text-xs sm:text-sm">Enjoy your favorite shows in glorious 1080p.</p></div></li>
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">New Content Daily</h4><p className="text-gray-400 text-xs sm:text-sm">We&apos;re constantly adding new series and episodes.</p></div></li>
        </ul>

        <div className="mb-4">
            <label className="flex items-center justify-center gap-2 text-gray-400 text-sm cursor-pointer">
                <input type="checkbox" onChange={(e) => onDontShowAgain(e.target.checked)} className="form-checkbox h-4 w-4 text-[#E50914] bg-gray-800 border-gray-600 rounded focus:ring-[#E50914]" />
                Don&apos;t show this again
            </label>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-[#E50914] hover:bg-red-700 text-white font-medium py-2.5 sm:py-3 px-4 rounded-lg transition-all transform hover:scale-105 text-sm sm:text-base"
        >
          Start Exploring
        </button>
      </div>
    </div>
  );
};

export { WelcomePopup };
