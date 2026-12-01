'use client';
// Moved verbatim from app/community/page.js.
import { BarChart3 } from 'lucide-react';
import { EnhancedSkeleton } from './EnhancedSkeleton';

const CommunityPolls = ({ polls, loading, onVote }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <EnhancedSkeleton className="h-6 w-3/4 mb-4" variant="text" />
                        <div className="space-y-3">
                            {[...Array(3)].map((_, j) => (
                                <EnhancedSkeleton key={j} className="h-10 w-full" variant="button" />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {polls.map((poll) => (
                <div key={poll.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                    <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-[#E50914]" />
                        {poll.question}
                    </h4>
                    <div className="space-y-3">
                        {poll.options.map((option, index) => (
                            <button
                                key={index}
                                onClick={() => onVote(poll.id, index)}
                                className="w-full p-3 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg text-left text-gray-300 hover:text-white transition-all duration-200 border border-gray-600/30 hover:border-gray-500/50"
                            >
                                <div className="flex items-center justify-between">
                                    <span>{option.text}</span>
                                    <span className="text-sm text-gray-400">{option.votes} votes</span>
                                </div>
                                <div className="w-full bg-gray-700/50 rounded-full h-2 mt-2">
                                    <div
                                        className="bg-[#E50914] h-2 rounded-full transition-all duration-500"
                                        style={{ width: `${(option.votes / poll.totalVotes) * 100}%` }}
                                    />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};

export { CommunityPolls };
