'use client';
// Moved verbatim from app/my-profile/page.js.
import { RewardsSectionSkeleton } from './RewardsSectionSkeleton';
import { Milestone } from './Milestone';

const RewardsSection = ({ milestoneData, isLoading, onClaim, claimingBadge, onApplyTag, applyingTag }) => {
    if (isLoading || !milestoneData) {
        return (
            <section id="rewards" className="scroll-mt-20">
                <RewardsSectionSkeleton />
            </section>
        );
    }

    const { user, milestones, earnedBadges } = milestoneData;
    const userXP = user.xp || 0;
    const claimableBadges = user.claimableBadges || [];

    return (
        <section id="rewards" className="scroll-mt-20 pt-8">
            <h2 className="text-2xl font-bold text-white mb-4">Rewards & Progress</h2>
            <div className="bg-[#18181B] border border-gray-800 rounded-xl p-6 md:p-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
                    <div>
                        <span className="text-sm text-gray-400">Level {user.level || 1}</span>
                        <p className="text-2xl font-bold text-white">{userXP.toLocaleString()} XP</p>
                    </div>
                     <div className="text-left sm:text-right">
                         <span className="text-sm text-gray-400">Current Tag</span>
                         <p className="text-lg font-bold text-white">{user.nameTag || 'Beginner'}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {milestones && milestones.filter(m => m.name !== 'New').map((milestone) => (
                        <div key={milestone.name}>
                            <Milestone
                                milestone={milestone}
                                userXP={userXP}
                                isClaimed={earnedBadges.includes(milestone.name)}
                                isClaimable={claimableBadges.includes(milestone.name)}
                                onClaim={onClaim}
                                isClaiming={claimingBadge === milestone.name}
                            />
                        </div>
                    ))}
                </div>
                
                <div className="mt-8 pt-6 border-t border-gray-700/50">
                    <h3 className="text-lg font-semibold text-white mb-3">Apply Your Tag</h3>
                    <p className="text-sm text-gray-400 mb-4">Select one of your earned tags to display next to your username.</p>
                    <div className="flex flex-wrap gap-3 items-center">
                        {milestones.filter(m => m.name === 'New' || earnedBadges.includes(m.name)).map(milestone => {
                             const isActive = user.nameTag === milestone.tag;
                             return (
                                <button
                                    key={milestone.name}
                                    onClick={() => onApplyTag(milestone.name)}
                                    disabled={isActive || applyingTag === milestone.name}
                                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2
                                        ${isActive ? 'bg-green-600 text-white cursor-default' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}
                                        ${applyingTag === milestone.name ? 'cursor-wait opacity-70' : ''}
                                    `}
                                >
                                    {milestone.icon} {milestone.tag}
                                </button>
                             );
                        })}
                         {earnedBadges.length === 0 && (
                            <p className="text-sm text-gray-500 self-center ml-2">Earn some rewards to unlock more tags!</p>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};

export { RewardsSection };
