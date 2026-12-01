'use client';
// Moved verbatim from app/my-profile/page.js.

const SectionSkeleton = () => (
    <div className="mt-8">
        <div className="h-8 w-1/3 bg-gray-700/50 rounded-md animate-pulse mb-6"></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
                <div key={i} className="rounded-lg bg-[#18181B]">
                    <div className="aspect-[2/3] w-full bg-gray-700/50 rounded-md animate-pulse"></div>
                    <div className="p-2">
                        <div className="h-4 w-full bg-gray-700/50 rounded-md animate-pulse mb-2"></div>
                        <div className="h-3 w-1/2 bg-gray-700/50 rounded-md animate-pulse"></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

export { SectionSkeleton };
