'use client';
// Moved verbatim from app/watch/page.js.
import { useState, useEffect, useCallback } from 'react';
import { Star } from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import { ApiService } from './shared';
import { SkeletonLoader } from './SkeletonLoader';
import { formatScore } from '@/lib/utils';

const VotingSection = ({ animeDetails, onAuthRequired }) => {
    const [voteData, setVoteData] = useState({ bad: 0, good: 0, excellent: 0, total: 0 });
    const [userVote, setUserVote] = useState(null);
    const [loading, setLoading] = useState(true);
    const { isLoggedIn } = useProfileStore();

    const fetchVotes = useCallback(async () => {
        if (!animeDetails?._id) return;
        setLoading(true);
        try {
            const data = await ApiService.getVotes(animeDetails._id);
            setVoteData(data.voteCounts);
            setUserVote(data.userVote);
        } catch (error) { console.error("Failed to fetch votes:", error); } 
        finally { setLoading(false); }
    }, [animeDetails?._id]);

    useEffect(() => { fetchVotes(); }, [fetchVotes]);

    const handleVote = async (voteType) => {
        if (!isLoggedIn) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        const oldUserVote = userVote;
        const oldVoteData = { ...voteData };
        try {
            setUserVote(voteType);
            const newVoteData = { ...oldVoteData };
            if (oldUserVote && oldUserVote !== voteType) newVoteData[oldUserVote]--;
            if (oldUserVote !== voteType) newVoteData[voteType]++;
            if (!oldUserVote) newVoteData.total++;
            setVoteData(newVoteData);
            await ApiService.postVote(animeDetails._id, voteType);
        } catch (error) {
            console.error("Failed to cast vote:", error);
            setUserVote(oldUserVote);
            setVoteData(oldVoteData);
        }
    };

    if (loading) return <SkeletonLoader className="h-36 w-full" />;
    
    const voteOptions = [ { type: 'bad', label: 'Boring', emoji: '😩' }, { type: 'good', label: 'Great', emoji: '😃' }, { type: 'excellent', label: 'Amazing', emoji: '🤩' }];

    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4">
            {/* The score is AniList's rating; the votes are SakuraTV members' reactions. */}
            <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                    <span className="text-xl font-bold text-yellow-400 flex items-center gap-1"><Star className="w-6 h-6 fill-current" />{formatScore(animeDetails.score)}</span>
                    <span className="text-xs text-gray-400">AniList score</span>
                </div>
                <div className="text-right">
                    <span className="block text-sm text-gray-200 font-semibold">{voteData.total} {voteData.total === 1 ? 'vote' : 'votes'}</span>
                    <span className="text-xs text-gray-400">from SakuraTV members</span>
                </div>
            </div>
            <p className="text-sm text-gray-400 mb-3">What do you think about this anime?</p>
            <div className="flex justify-between gap-2">
                {voteOptions.map(({ type, label, emoji }) => (
                    <button key={type} onClick={() => handleVote(type)} className={`text-center p-2 rounded-md transition-all duration-200 flex-1 ${userVote === type ? 'bg-[#E50914] scale-105 shadow-lg shadow-red-500/20' : 'bg-gray-800/80 hover:bg-gray-700/80'}`}>
                        <div className="text-2xl mb-1">{emoji}</div>
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="text-xs text-gray-400 mt-1">({voteData[type] || 0})</div>
                    </button>
                ))}
            </div>
        </div>
    );
};

export { VotingSection };
