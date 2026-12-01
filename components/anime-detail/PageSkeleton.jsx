'use client';
// Moved verbatim from app/anime-detail/page.js.
import Header from '@/components/Header';
import { Skeleton } from './Skeleton';
import { SkeletonCard } from './SkeletonCard';

const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        
        {/* Hero Section Skeleton */}
        <section className="relative min-h-[80vh] flex items-end overflow-hidden">
            <Skeleton className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/90 to-[#0B0B0B]/50" />
            
            <div className="relative container mx-auto px-4 w-full pb-12 pt-16">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center lg:items-end">
                    {/* Poster Skeleton */}
                    <div className="w-48 sm:w-64 lg:w-72 flex-shrink-0">
                        <Skeleton className="w-full h-[432px] rounded-2xl" />
                    </div>
                    
                    {/* Info Skeleton */}
                    <div className="flex-1 text-center lg:text-left space-y-6">
                        <div className="space-y-3">
                            <Skeleton className="h-12 w-3/4 mx-auto lg:mx-0" />
                            <Skeleton className="h-6 w-1/2 mx-auto lg:mx-0" />
                        </div>
                        
                        <div className="flex flex-wrap justify-center lg:justify-start gap-3">
                            {[...Array(4)].map((_, i) => (
                                <Skeleton key={i} className="h-8 w-20 rounded-full" />
                            ))}
                        </div>
                        
                        <div className="space-y-2">
                            {[...Array(3)].map((_, i) => (
                                <Skeleton key={i} className="h-4 w-full" />
                            ))}
                        </div>
                        
                        <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                            <Skeleton className="h-12 w-32" />
                            <Skeleton className="h-12 w-12" />
                            <Skeleton className="h-12 w-12" />
                            <Skeleton className="h-12 w-12" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
        
        {/* Main Content Skeleton */}
        <main className="container mx-auto px-4 py-8 sm:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <Skeleton className="h-48 w-full rounded-2xl" />
                    <Skeleton className="h-64 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
                <div className="space-y-6">
                    <Skeleton className="h-48 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
            </div>
        </main>
        
        {/* Recommendations Skeleton */}
        <section className="container mx-auto px-4 py-12">
            <div className="mb-8">
                <Skeleton className="h-8 w-64 mb-4" />
                <Skeleton className="h-6 w-96" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                {[...Array(12)].map((_, i) => (
                    <SkeletonCard key={i} />
                ))}
            </div>
        </section>
    </div>
);

export { PageSkeleton };
