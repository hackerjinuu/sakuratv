'use client';
// Moved verbatim from app/help/page.js.
import { Skeleton } from './Skeleton';

const TicketListSkeleton = () => (
    <div className="space-y-3 p-2">
        {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between items-center p-4 bg-[#1f1f23] rounded-lg border border-gray-700">
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-48" />
                </div>
                <div className="space-y-2 text-right">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-20" />
                </div>
            </div>
        ))}
    </div>
);

export { TicketListSkeleton };
