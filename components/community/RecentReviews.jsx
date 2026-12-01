'use client';
// Moved verbatim from app/community/page.js.
import Image from 'next/image';
import { Star, ThumbsUp } from 'lucide-react';
import ShareButton from '@/components/ShareButton';
import { animeUrl } from '@/lib/share';
import { EnhancedSkeleton } from './EnhancedSkeleton';

// --- New Community Components ---
const RecentReviews = ({ reviews, loading }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <div className="flex items-start gap-4">
                            <EnhancedSkeleton className="w-12 h-12 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-3">
                                <EnhancedSkeleton className="h-4 w-1/3" variant="text" />
                                <EnhancedSkeleton className="h-4 w-2/3" variant="text" />
                                <EnhancedSkeleton className="h-16 w-full" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {reviews.map((review) => (
                <div key={review._id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group">
                    <div className="flex items-start gap-4">
                        <Image
                            src={review.userId?.profileImage || 'https://placehold.co/48x48/E50914/white?text=U'}
                            alt={review.userId?.username || 'User'}
                            width={48}
                            height={48}
                            className="rounded-full border-2 border-[#E50914]/30"
                        />
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-semibold text-white">{review.userId?.username || 'Anonymous'}</span>
                                <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-600'}`}
                                        />
                                    ))}
                                </div>
                            </div>
                            <p className="text-gray-300 text-sm mb-3 line-clamp-3">{review.reviewText}</p>
                            <div className="flex items-center justify-between text-xs text-gray-400">
                                <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                                <div className="flex items-center gap-4">
                                    <button className="flex items-center gap-1 hover:text-[#E50914] transition-colors">
                                        <ThumbsUp className="w-4 h-4" />
                                        <span>0</span>
                                    </button>
                                    <ShareButton
                                        url={() => (review.animeId?._id ? animeUrl(review.animeId._id) : window.location.href)}
                                        title={review.animeId?.title_english || review.animeId?.title || 'sakuraTV review'}
                                        text={`${review.userId?.username || 'A fan'} rated ${review.animeId?.title_english || review.animeId?.title || 'this anime'} ${review.rating}/10 on sakuraTV`}
                                        className="flex items-center gap-1 hover:text-[#E50914] transition-colors"
                                        iconClassName="w-4 h-4"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export { RecentReviews };
