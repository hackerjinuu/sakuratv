'use client';
// Moved verbatim from app/my-profile/page.js.
import { useRouter } from 'next/navigation';
import { EmptyStateComponent } from '@/components/StatusComponents';
import { SectionSkeleton } from './SectionSkeleton';
import { ActivityCard } from './ActivityCard';
import { RecentlyWatchedCard } from './RecentlyWatchedCard';
import { AnimeCard } from './AnimeCard';

const ContentSection = ({ id, title, data, onRemove, isLoading, onPlayClick }) => {
    const isActivity = id === 'activity';
    const isRecentlyWatched = id === 'recently-watched';
    const router = useRouter();

    const handleBrowse = () => {
        router.push('/Search');
    };

    return (
        <section id={id} className="scroll-mt-20 pt-8">
            <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
            {isLoading ? (
                <SectionSkeleton />
            ) : data && data.length > 0 ? (
                isActivity ? (
                    <div className="space-y-4">
                        {data.map(activityItem => (
                           <ActivityCard key={activityItem._id} activity={activityItem} />
                        ))}
                    </div>
                ) : isRecentlyWatched ? (
                    <div className="space-y-4">
                        {data.map(watchEvent => (
                           <RecentlyWatchedCard key={watchEvent._id} watchEvent={watchEvent} />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {data.map(anime => (
                            anime && <AnimeCard key={anime._id} anime={anime} onRemove={onRemove} onPlay={onPlayClick} />
                        ))}
                    </div>
                )
            ) : (
                <div className="py-8">
                    <EmptyStateComponent 
                        title={id === 'recently-watched' ? 'No Watch History' : `Your ${title} is Empty`}
                        message={id === 'recently-watched' ? "You haven't watched anything yet. Start watching to build your history!" : "Start exploring and add some anime to see them here!"}
                        actionText="Browse Anime"
                        onAction={handleBrowse}
                    />
                </div>
            )}
        </section>
    );
};

export { ContentSection };
