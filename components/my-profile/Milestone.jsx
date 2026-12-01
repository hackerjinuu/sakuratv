'use client';
// Moved verbatim from app/my-profile/page.js.
import { Star } from 'lucide-react';

const Milestone = ({ milestone, userXP, isClaimed, isClaimable, onClaim, isClaiming }) => {
    const isUnlocked = userXP >= milestone.threshold;
    const progressPercent = milestone.threshold > 0 ? (isUnlocked ? 100 : Math.min(100, (userXP / milestone.threshold) * 100)) : 100;

    let statusComponent;
    if (isClaimed) {
        statusComponent = <span className="text-xs font-bold text-green-400 flex items-center gap-1.5"><Star className="w-3 h-3"/> CLAIMED</span>;
    } else if (isUnlocked) {
        statusComponent = (
            <button 
                onClick={() => onClaim(milestone.name)}
                disabled={isClaiming}
                className="w-full px-3 py-1.5 bg-[#E50914] text-white rounded-md text-xs font-semibold hover:bg-red-700 transition-colors disabled:bg-gray-600 disabled:cursor-wait"
            >
                {isClaiming ? 'Claiming...' : 'Claim'}
            </button>
        );
    } else {
         statusComponent = (
             <div className="w-full bg-gray-600 rounded-full h-1.5" title={`${Math.floor(progressPercent)}%`}>
                <div className="bg-blue-500 h-1.5 rounded-full" style={{width: `${progressPercent}%`}}></div>
            </div>
        );
    }
    
    return (
        <div className={`relative p-4 rounded-lg border flex flex-col justify-between overflow-hidden transition-all duration-300
            ${isClaimed ? 'bg-green-900/40 border-green-700/50' : ''}
            ${isUnlocked && !isClaimed ? 'bg-yellow-900/30 border-yellow-600/50 animate-[pulse_3s_ease-in-out_infinite]' : ''}
            ${!isUnlocked ? 'bg-gray-800/50 border-gray-700 opacity-60' : ''}
        `}>
            <div>
                 <div className={`text-4xl mb-2 ${milestone.color}`}>{milestone.icon}</div>
                 <h4 className="font-bold text-white">{milestone.name}</h4>
                 <p className="text-xs text-gray-400">{milestone.tag} - {milestone.requirement}</p>
            </div>
            <div className="mt-4 h-6 flex items-center">
                {statusComponent}
            </div>
        </div>
    );
};

export { Milestone };
