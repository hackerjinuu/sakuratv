'use client';
// Moved verbatim from app/public-profile/page.js.
import { useState, useEffect } from 'react';
import Image from 'next/image';

const UserProfileCard = ({ profile }) => {
    const [progressWidth, setProgressWidth] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            const targetWidth = (profile.currentLevelIndex / (profile.levels.length - 1)) * 100;
            setProgressWidth(targetWidth);
        }, 300);
        return () => clearTimeout(timer);
    }, [profile]);

    return (
        <div className="bg-[#18181B] border border-gray-700/50 p-6 rounded-xl shadow-lg">
            <div className="flex items-center space-x-4">
                <Image src={profile.avatar} alt={profile.name} width={80} height={80} className="w-20 h-20 rounded-full border-2 border-[#E50914]" />
                <div>
                    <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
                    <p className="text-sm text-gray-400">Joined: {profile.joined}</p>
                </div>
            </div>
            <div className="mt-6 flex items-baseline space-x-2">
                <p className="text-3xl font-bold text-white">Power: {profile.power}</p>
                <p className="text-green-400 font-semibold text-sm flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                    {profile.progress}
                </p>
            </div>
            <p className="text-sm text-gray-400 mt-1">Learning History</p>
            <div className="mt-8">
                <div className="relative">
                    <div className="h-1.5 bg-gray-700/50 rounded-full"></div>
                    <div className="absolute top-0 left-0 h-1.5 bg-[#E50914] rounded-full transition-all duration-1000 ease-out" style={{ width: `${progressWidth}%` }}></div>
                    <div className="flex justify-between mt-2 -mx-1">{profile.levels.map((level, index) => (<div key={level.name} className="flex flex-col items-center relative"><div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-colors duration-500 ${index <= profile.currentLevelIndex ? 'bg-[#E50914] border-red-500/50' : 'bg-gray-700/50 border-gray-600'}`}><div className="text-sm">{level.icon}</div></div></div>))}</div>
                </div>
                <div className="flex justify-between mt-3 text-xs text-gray-400">{profile.levels.map((level) => (<div key={level.name} className="text-center w-1/5"><p className="font-semibold text-gray-300">{level.name}</p><p>{level.value}</p></div>))}</div>
            </div>
        </div>
    );
};

export { UserProfileCard };
