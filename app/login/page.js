'use client';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react'; // useState aur useEffect ko import karein
import {
  User,
  History,
  Heart,
  Bell,
  FileCog,
  Settings,
  LogOut,
  ChevronRight,
  LogIn,
  Eye,
  EyeOff,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProfileStore } from '@/lib/profileStore'; // Humara state management store

export default function UserProfilePanel() {
  const router = useRouter();
  
  // Component states
  const [isClient, setIsClient] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Login Form states
  const [email, setEmail] = useState('jatin@example.com');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Store se state aur actions ko alag-alag get karein
  const isLoggedIn = useProfileStore((state) => state.isLoggedIn);
  const user = useProfileStore((state) => state.user);
  const login = useProfileStore((state) => state.login);
  const logout = useProfileStore((state) => state.logout);

  // Login submission ko handle karein
  const handleLogin = async (e) => {
    e.preventDefault(); // Form ko page reload karne se rokein
    setIsLoading(true);
    setError('');
    try {
      // Store se login action ko call karein
      await login(email, password);
      // Safal login par, dialog apne aap band ho jayega
    } catch (err) {
      // Agar login fail hota hai to error dikhayein
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const menuItems = [
    { label: 'Profile', icon: User, action: () => router.push('/profile') },
    { label: 'Continue Watching', icon: History, action: () => router.push('/continue-watching') },
    { label: 'Watch List', icon: Heart, action: () => router.push('/watchlist') },
    { label: 'Notifications', icon: Bell, action: () => router.push('/notifications') },
    { label: 'MAL Import / Export', icon: FileCog, action: () => router.push('/mal-sync') },
  ];

  // Jab tak component client par mount nahi hota, ek placeholder dikhayein
  if (!isClient) {
    return <div className="h-10 w-24 rounded-md bg-gray-800 animate-pulse"></div>;
  }

  // Agar user logged in nahi hai, to login dialog dikhayein
  if (!isLoggedIn) {
    return (
      <Dialog onOpenChange={() => { setError(''); setIsLoading(false); }}>
        <DialogTrigger asChild>
          <Button variant="outline" className="bg-[#18181B] hover:bg-gray-700 border border-gray-700 text-[#E50914] px-8 py-3 rounded-lg font-medium transition-colors">
            <LogIn className="mr-2 h-4 w-4" />
            Login
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px] bg-[#1A1A1A] border-gray-700 text-gray-200">
          <DialogHeader>
            <DialogTitle className="text-white">Sign In</DialogTitle>
            <DialogDescription className="text-gray-400">
              Apne account ko access karne ke liye credentials enter karein.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogin}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="email-login" className="text-right text-gray-300">
                  Email
                </Label>
                <Input 
                  id="email-login" 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="col-span-3 bg-gray-800 border-gray-600 text-white"
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="password-login"  className="text-right text-gray-300">
                  Password
                </Label>
                <div className="col-span-3 relative">
                  <Input 
                    id="password-login" 
                    type={showPassword ? "text" : "password"} 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-gray-800 border-gray-600 text-white pr-10" 
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white cursor-pointer"
                    disabled={isLoading}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              {error && (
                <div className="col-span-4 text-center text-red-500 text-sm p-2 bg-red-900/20 rounded-md">
                  {error}
                </div>
              )}
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white" disabled={isLoading}>
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // Agar user logged in hai, to profile dropdown dikhayein
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user?.profileImage || 'https://github.com/shadcn.png'} alt="User Profile" />
            <AvatarFallback>{user?.name?.substring(0, 2).toUpperCase() || 'U'}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-72 p-2 bg-[#1A1A1A] border-gray-700 text-gray-200"
        align="end"
        forceMount
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center space-x-3 p-2">
            <Avatar className="h-10 w-10">
               <AvatarImage src={user?.profileImage || 'https://github.com/shadcn.png'} alt="User Profile" />
               <AvatarFallback>{user?.name?.substring(0, 2).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none text-white">{user?.name || 'Guest User'}</p>
              <p className="text-xs leading-none text-gray-400">{user?.email || 'no-email@example.com'}</p>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-700" />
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
        <DropdownMenuItem
          onClick={() => router.push('/settings')}
          className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white"
        >
          <Settings className="mr-3 h-5 w-5 text-gray-400" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={logout}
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
