'use client';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  User,
  History,
  Bookmark,
  Heart,
  Bell,
  FileCog,
  HelpCircle,
  LogOut,
  ChevronRight,
  LogIn,
  UserPlus,
  Shield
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProfileStore } from '@/lib/profileStore';
import { AuthForm } from '@/components/account/AuthForm';

/**
 * Header account control: a Login button that opens the sign-in pop-up, or the
 * user's avatar menu once signed in. (This used to live in app/login/page.js,
 * which made /login show only this button.)
 */
export default function UserMenu() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [dialogOpen, setDialogOpen] = useState(false);
  const { isLoggedIn, user, logout, fetchUserData } = useProfileStore();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Fetch fresh user data on mount if logged in to prevent showing stale data
  useEffect(() => {
    if (isClient && isLoggedIn) {
      fetchUserData();
    }
  }, [isClient, isLoggedIn, fetchUserData]);

  const menuItems = [
    { label: 'Profile', icon: User, action: () => router.push('/my-profile') },
    { label: 'Continue Watching', icon: History, action: () => router.push('/my-profile#recently-watched') },
    { label: 'Watch List', icon: Bookmark, action: () => router.push('/my-profile#watchlist') },
    { label: 'Favorites', icon: Heart, action: () => router.push('/my-profile#favorites') },
    { label: 'Notifications', icon: Bell, action: () => router.push('/my-profile') },
    { label: 'MAL Import / Export', icon: FileCog, action: () => router.push('/coming') },
  ];

  if (!isClient) {
    return <div className="h-10 w-24 rounded-md bg-gray-800 animate-pulse"></div>;
  }

  if (!isLoggedIn) {
    return (
      <Dialog open={dialogOpen} onOpenChange={(isOpen) => {
        setDialogOpen(isOpen);
        if (!isOpen) setMode('login');
      }}>
        <DialogTrigger asChild>
          <Button variant="outline" className="bg-[#18181B] hover:bg-gray-700 border border-gray-700 text-[#E50914] px-8 py-3 rounded-lg font-medium transition-all duration-200 hover:border-[#E50914]/50">
            <LogIn className="mr-2 h-4 w-4" />
            Login
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[450px] max-w-[95vw] bg-[#1A1A1A] border-gray-700 text-gray-200 p-6">
          <DialogHeader>
            <DialogTitle className="text-white text-2xl flex items-center gap-2">
              {mode === 'login' ? <><LogIn className="h-6 w-6 text-[#E50914]" />Sign In</> : <><UserPlus className="h-6 w-6 text-[#E50914]" />Create Account</>}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {mode === 'login' ? 'Welcome back! Sign in to continue.' : 'Join us and start your anime adventure.'}
            </DialogDescription>
          </DialogHeader>
          
          <AuthForm mode={mode} onModeChange={setMode} onDone={() => { setDialogOpen(false); setMode('login'); }} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user?.profileImage || ''} alt="User Profile" />
            <AvatarFallback className="bg-[#E50914] text-white font-semibold">
              {user?.username?.substring(0, 2).toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72 p-2 bg-[#1A1A1A] border-gray-700 text-gray-200 shadow-2xl" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center space-x-3 p-2">
            <Avatar className="h-10 w-10">
               <AvatarImage src={user?.profileImage || ''} alt="User Profile" />
               <AvatarFallback className="bg-[#E50914] text-white font-semibold">
                 {user?.username?.substring(0, 2).toUpperCase() || 'U'}
               </AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium leading-none text-white">{user?.username || 'Guest User'}</p>
                {user?.role === 'admin' ? (
                  <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Shield size={10} /> ADMIN
                  </span>
                ) : user?.nameTag && (
                  <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {user.nameTag}
                  </span>
                )}
              </div>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-700" />
        <DropdownMenuGroup>
          {menuItems.map((item) => (
            <DropdownMenuItem key={item.label} onClick={item.action} className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white rounded-md">
              <item.icon className="mr-3 h-5 w-5 text-gray-400" />
              <span>{item.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-gray-700" />
        <DropdownMenuItem onClick={() => router.push('/help')} className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white rounded-md">
          <HelpCircle className="mr-3 h-5 w-5 text-gray-400" />
          <span>Help</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logout} className="cursor-pointer h-10 justify-between focus:bg-red-900/40 focus:text-red-400 rounded-md">
          <div className="flex items-center"><LogOut className="mr-3 h-5 w-5" /><span>Logout</span></div>
          <ChevronRight className="h-5 w-5" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

