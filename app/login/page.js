'use client';
import { useRouter } from 'next/navigation';
import {
  User,
  History,
  Heart,
  Bell,
  FileCog,
  Settings,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProfileStore } from '@/lib/profileStore'; // Assuming this store exists

export default function UserProfilePanel() {
  const router = useRouter();
  const profileImage = useProfileStore((state) => state.profileImage);

  // You can fetch this data from your state or auth context
  const userName = 'jatinarora';
  const userEmail = 'jatin7340158884anmol@gmail.com';

  const menuItems = [
    {
      label: 'Profile',
      icon: User,
      action: () => router.push('/profile'),
    },
    {
      label: 'Continue Watching',
      icon: History,
      action: () => router.push('/continue-watching'),
    },
    {
      label: 'Watch List',
      icon: Heart,
      action: () => router.push('/watchlist'),
    },
    {
      label: 'Notifications',
      icon: Bell,
      action: () => router.push('/notifications'),
    },
    {
      label: 'MAL Import / Export',
      icon: FileCog,
      action: () => router.push('/mal-sync'),
    },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
          <Avatar className="h-10 w-10">
            <AvatarImage src={profileImage || 'https://github.com/shadcn.png'} alt="User Profile" />
            <AvatarFallback>JA</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-72 p-2 bg-[#1A1A1A] border-gray-700 text-gray-200"
        align="end"
        forceMount
      >
        {/* User Info Header */}
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center space-x-3 p-2">
            <Avatar className="h-10 w-10">
               <AvatarImage src={profileImage || 'https://github.com/shadcn.png'} alt="User Profile" />
               <AvatarFallback>JA</AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none text-white">{userName}</p>
              <p className="text-xs leading-none text-gray-400">{userEmail}</p>
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-gray-700" />

        {/* Main Navigation Group */}
        <DropdownMenuGroup>
          {menuItems.map((item) => (
            <DropdownMenuItem
              key={item.label}
              onClick={item.action}
              className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white"
            >
              <item.icon className="mr-3 h-5 w-5 text-gray-400" />
              <span>{item.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="bg-gray-700" />

        {/* Settings */}
        <DropdownMenuItem
          onClick={() => router.push('/settings')}
          className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white"
        >
          <Settings className="mr-3 h-5 w-5 text-gray-400" />
          <span>Settings</span>
        </DropdownMenuItem>

        {/* Logout */}
        <DropdownMenuItem
          // Add your logout logic here
          onClick={() => console.log('logout')}
          className="cursor-pointer h-10 justify-between focus:bg-red-900/40 focus:text-red-400"
        >
          <div className="flex items-center">
            <LogOut className="mr-3 h-5 w-5" />
            <span>Logout</span>
          </div>
          <ChevronRight className="h-5 w-5" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}