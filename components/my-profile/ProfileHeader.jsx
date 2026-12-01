'use client';
// Moved verbatim from app/my-profile/page.js.
import { Edit } from 'lucide-react';
import { CustomImage } from './CustomImage';

// --- PAGE SECTIONS ---
const ProfileHeader = ({ profile, onEditClick }) => {
    if (!profile) {
        return (
            <div id="profile" className="flex flex-col md:flex-row items-center gap-6 md:gap-8 p-6 md:p-8 bg-[#18181B] border border-gray-800 rounded-xl animate-pulse">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gray-700/50 flex-shrink-0"></div>
                <div className="flex-grow w-full">
                    <div className="h-8 w-1/2 bg-gray-700/50 rounded-md mb-3"></div>
                    <div className="h-5 w-1/3 bg-gray-700/50 rounded-md mb-6"></div>
                    <div className="flex flex-wrap gap-4">
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                    </div>
                </div>
            </div>
        );
    }
    
    const joinDate = new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    const tagColorClass = profile.role === 'admin' 
        ? 'bg-red-600/80 border-red-500/50' 
        : 'bg-blue-600/80 border-blue-500/50';

    return(
        <section id="profile" className="scroll-mt-20">
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8 p-6 md:p-8 bg-[#18181B] border border-gray-800 rounded-xl">
                <CustomImage 
                    src={profile.profileImage || `https://placehold.co/128x128/E50914/FFFFFF?text=${profile.username.charAt(0)}`} 
                    alt="User profile picture"
                    width={128}
                    height={128}
                    className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-gray-700"
                />
                <div className="flex-grow text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-3 flex-wrap">
                      <h1 className="text-3xl md:text-4xl font-bold text-white">{profile.username}</h1>
                      {(profile.nameTag || profile.role === 'admin') && (
                        <span className={`text-xs font-bold px-3 py-1 ${tagColorClass} text-white rounded-full tracking-wider uppercase border`}>
                          {profile.role === 'admin' ? 'Admin' : profile.nameTag}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 mt-1">Joined on {joinDate}</p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-6 text-center">
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{profile.totalComments || 0}</p>
                            <p className="text-sm text-gray-400">Comments</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{profile.stats?.totalEpisodes.toLocaleString() || 0}</p>
                            <p className="text-sm text-gray-400">Episodes</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{Math.round(profile.stats?.totalMinutes / 60).toLocaleString() || 0}</p>
                            <p className="text-sm text-gray-400">Hours</p>
                        </div>
                    </div>
                </div>
                 <button 
                    onClick={onEditClick}
                    className="mt-4 md:mt-0 md:ml-auto flex items-center gap-2 px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-sm hover:bg-gray-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit Profile
                </button>
            </div>
        </section>
    );
};

export { ProfileHeader };
