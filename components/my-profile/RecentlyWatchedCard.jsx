'use client';
// Moved verbatim from app/my-profile/page.js.
import Link from 'next/link';
import { Play } from 'lucide-react';
import { CustomImage } from './CustomImage';

const RecentlyWatchedCard = ({ watchEvent }) => {
    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + " years ago";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + " months ago";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + " days ago";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + " hours ago";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + " minutes ago";
        return Math.floor(seconds) + " seconds ago";
    }

    if (!watchEvent.animeId) {
        return null; // Don't render if anime data is missing
    }

    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-3 flex items-center gap-4 transition-all hover:border-gray-700 hover:bg-gray-800/20">
            <Link href={`/anime-detail?id=${watchEvent.animeId._id}`} className="w-16 h-24 flex-shrink-0">
                <CustomImage
                  src={watchEvent.animeId.image_url}
                  alt={watchEvent.animeId.title_english || watchEvent.animeId.title}
                  width={64}
                  height={96}
                  className="w-full h-full object-cover rounded-md"
                />
            </Link>
            <div className="flex-grow min-w-0">
                <Link href={`/anime-detail?id=${watchEvent.animeId._id}`}>
                    <p className="font-semibold text-white text-md truncate hover:text-[#E50914] transition-colors">{watchEvent.animeId.title_english || watchEvent.animeId.title}</p>
                </Link>
                <p className="text-sm text-gray-400">Watched Episode {watchEvent.episodeNumber}</p>
                <p className="text-xs text-gray-500 mt-2">{timeAgo(watchEvent.updatedAt || watchEvent.watchedAt)}</p>
            </div>
            <Link href={`/watch?id=${watchEvent.animeId._id}&ep=${watchEvent.episodeNumber}`} className="ml-auto p-3 bg-gray-700/50 rounded-full hover:bg-[#E50914] transition-colors flex-shrink-0">
                <Play className="w-5 h-5 text-white" />
            </Link>
        </div>
    );
};

export { RecentlyWatchedCard };
