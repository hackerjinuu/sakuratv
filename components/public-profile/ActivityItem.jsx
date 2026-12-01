'use client';
// Moved verbatim from app/public-profile/page.js.
import Link from 'next/link';
import Image from 'next/image';

const ActivityItem = ({ activity, user }) => (
    <li className="flex items-start space-x-3 py-4">
        <Image src={user.avatar} alt={user.name} width={32} height={32} className="w-8 h-8 rounded-full mt-1 flex-shrink-0" />
        <div>
            <p className="text-sm text-gray-300"><Link href={`/public-profile?username=${user.name}`} className="font-bold text-white hover:underline cursor-pointer">{user.name}</Link> {activity.text}</p>
            <p className="text-xs text-gray-500 mt-1">{activity.time ? new Date(activity.time).toLocaleString() : ''}</p>
        </div>
    </li>
);

export { ActivityItem };
