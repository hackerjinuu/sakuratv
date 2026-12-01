'use client';
// Moved verbatim from app/community/page.js.
import Image from 'next/image';
import { MessageSquare, ThumbsUp, Eye, Flame } from 'lucide-react';
import { EnhancedSkeleton } from './EnhancedSkeleton';

const TrendingDiscussions = ({ discussions, loading }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <div className="flex items-start gap-4">
                            <EnhancedSkeleton className="w-10 h-10 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-3">
                                <EnhancedSkeleton className="h-4 w-1/2" variant="text" />
                                <EnhancedSkeleton className="h-4 w-3/4" variant="text" />
                                <EnhancedSkeleton className="h-12 w-full" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {discussions.map((discussion) => (
                <div key={discussion.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group cursor-pointer">
                    <div className="flex items-start gap-4">
                        <div className="relative">
                            <Image
                                src={discussion.author.avatar}
                                alt={discussion.author.name}
                                width={40}
                                height={40}
                                className="rounded-full border border-gray-600"
                            />
                            {discussion.trending && (
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 rounded-full flex items-center justify-center">
                                    <Flame className="w-2.5 h-2.5 text-white" />
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-semibold text-white group-hover:text-[#E50914] transition-colors">{discussion.author.name}</span>
                                <span className="text-xs text-gray-400">in {discussion.category}</span>
                                {discussion.trending && (
                                    <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 text-xs rounded-full border border-orange-500/30">
                                        Trending
                                    </span>
                                )}
                            </div>
                            <h4 className="font-medium text-gray-200 mb-2 group-hover:text-white transition-colors">{discussion.title}</h4>
                            <p className="text-sm text-gray-400 line-clamp-2 mb-3">{discussion.preview}</p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                                <div className="flex items-center gap-4">
                                    <span>{discussion.timeAgo}</span>
                                    <div className="flex items-center gap-1">
                                        <MessageSquare className="w-3 h-3" />
                                        <span>{discussion.replies}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Eye className="w-3 h-3" />
                                        <span>{discussion.views}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="flex items-center gap-1 hover:text-[#E50914] transition-colors">
                                        <ThumbsUp className="w-3 h-3" />
                                        <span>{discussion.likes}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export { TrendingDiscussions };
