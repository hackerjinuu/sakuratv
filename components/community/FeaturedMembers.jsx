'use client';
// Moved verbatim from app/community/page.js.
import Image from 'next/image';
import { Award, Flame } from 'lucide-react';
import { EnhancedSkeleton } from './EnhancedSkeleton';

const FeaturedMembers = ({ members, loading }) => {
    if (loading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-4 rounded-xl border border-gray-700/50">
                        <div className="flex items-center gap-3">
                            <EnhancedSkeleton className="w-12 h-12 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-2">
                                <EnhancedSkeleton className="h-4 w-2/3" variant="text" />
                                <EnhancedSkeleton className="h-3 w-1/2" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {members.map((member) => (
                <div key={member.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group cursor-pointer">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <Image
                                src={member.avatar}
                                alt={member.name}
                                width={48}
                                height={48}
                                className="rounded-full border-2 border-[#E50914]/30 group-hover:border-[#E50914]/50 transition-colors"
                            />
                            {member.badge && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#E50914] rounded-full flex items-center justify-center">
                                    <Award className="w-3 h-3 text-white" />
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-white group-hover:text-[#E50914] transition-colors">{member.name}</h4>
                            <p className="text-sm text-gray-400">{member.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex items-center gap-1 text-xs text-yellow-400">
                                    <Flame className="w-3 h-3" />
                                    <span>{member.xp} XP</span>
                                </div>
                                <span className="text-xs text-gray-500">•</span>
                                <span className="text-xs text-gray-500">{member.posts} posts</span>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export { FeaturedMembers };
