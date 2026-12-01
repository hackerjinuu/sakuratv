'use client';
// Moved verbatim from app/my-profile/page.js.

const RewardsSectionSkeleton = () => (
    <div className="pt-8">
        <div className="h-8 w-1/4 bg-gray-700/50 rounded-md animate-pulse mb-6"></div>
        <div className="bg-[#18181B] border border-gray-800 rounded-xl p-6 md:p-8">
            <div className="flex justify-between items-center mb-6">
                <div className="w-1/3">
                    <div className="h-4 w-1/4 bg-gray-700/50 rounded-md mb-2 animate-pulse"></div>
                    <div className="h-6 w-1/2 bg-gray-700/50 rounded-md animate-pulse"></div>
                </div>
                 <div className="w-1/4">
                    <div className="h-4 w-1/2 ml-auto bg-gray-700/50 rounded-md mb-2 animate-pulse"></div>
                    <div className="h-6 w-3/4 ml-auto bg-gray-700/50 rounded-md animate-pulse"></div>
                </div>
            </div>
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-gray-800/50 rounded-lg p-4 h-36 animate-pulse"></div>
                ))}
            </div>
        </div>
    </div>
);

export { RewardsSectionSkeleton };
