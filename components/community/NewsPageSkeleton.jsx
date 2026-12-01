'use client';
// Moved verbatim from app/community/page.js.
import Header from '@/components/Header';
import { EnhancedSkeleton } from './EnhancedSkeleton';

const NewsPageSkeleton = () => (
    <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
        <Header />
        <main className="container mx-auto px-6 py-8">
            <EnhancedSkeleton className="h-12 w-1/2 mb-8" variant="text" />
            <div className="flex gap-4 mb-8 overflow-x-auto no-scrollbar">
                {[...Array(5)].map((_, i) => (
                    <EnhancedSkeleton key={i} className="h-10 w-24 flex-shrink-0" variant="button" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-8">
                    <EnhancedSkeleton className="h-96 w-full rounded-xl" variant="card" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EnhancedSkeleton className="h-72 w-full rounded-xl" variant="card" />
                        <EnhancedSkeleton className="h-72 w-full rounded-xl" variant="card" />
                    </div>
                </div>
                <div className="lg:col-span-4 space-y-6">
                    <EnhancedSkeleton className="h-8 w-3/4 mb-6" variant="text" />
                    <EnhancedSkeleton className="h-48 w-full rounded-xl" variant="card" />
                    <EnhancedSkeleton className="h-64 w-full rounded-xl" variant="card" />
                    <EnhancedSkeleton className="h-56 w-full rounded-xl" variant="card" />
                </div>
            </div>
        </main>
    </div>
);

export { NewsPageSkeleton };
