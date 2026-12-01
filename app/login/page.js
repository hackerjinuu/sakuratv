'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  User,
  History,
  Heart,
  Bell,
  FileCog,
  HelpCircle,
  LogOut,
  ChevronRight,
  LogIn,
  Eye,
  EyeOff,
  UserPlus,
  Loader2,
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
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProfileStore } from '@/lib/profileStore';
import { ErrorComponent } from '@/components/StatusComponents';

export default function UserProfilePanel() {
  const router = useRouter();
  
  // Component states
  const [isClient, setIsClient] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [dialogOpen, setDialogOpen] = useState(false);
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Store state and actions
  const { isLoggedIn, user, login, logout, register, fetchUserData } = useProfileStore();

  useEffect(() => {
    setIsClient(true);
  }, []);
  
  // Fetch fresh user data on mount if logged in to prevent showing stale data
  useEffect(() => {
    if (isClient && isLoggedIn) {
      fetchUserData();
    }
  }, [isClient, isLoggedIn, fetchUserData]);

  const resetFormState = () => {
    setEmail('');
    setPassword('');
    setUsername('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    setIsLoading(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Validation functions
  const validateForm = () => {
    if (mode === 'login') {
      if (!email || !password) return { valid: false, msg: 'Please fill in all fields' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { valid: false, msg: 'Please enter a valid email address' };
    } else {
      if (!username || !email || !password || !confirmPassword) return { valid: false, msg: 'Please fill in all fields' };
      if (username.length < 3) return { valid: false, msg: 'Username must be at least 3 characters long' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { valid: false, msg: 'Please enter a valid email address' };
      // Keep in sync with passwordProblem() in sakuratv-backend/utils/helpers.js
      if (password.length < 8) return { valid: false, msg: 'Password must be at least 8 characters long' };
      if (password.length > 128) return { valid: false, msg: 'Password must be at most 128 characters long' };
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return { valid: false, msg: 'Password must contain at least one letter and one number' };
      if (password !== confirmPassword) return { valid: false, msg: 'Passwords do not match' };
    }
    return { valid: true };
  };

  // Submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validation = validateForm();
    if (!validation.valid) {
      setError(validation.msg);
      return;
    }

    setIsLoading(true);
    
    try {
        if (mode === 'login') {
            await login(email, password);
            setSuccess('Login successful! Welcome back.');
        } else {
            await register(username, email, password, confirmPassword);
            setSuccess('Account created! We sent a link to your email: open it to verify your account before commenting.');
        }
        setTimeout(() => {
            setDialogOpen(false);
            resetFormState();
        }, mode === 'login' ? 1500 : 4000);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModeSwitch = () => {
    setMode(prev => prev === 'login' ? 'register' : 'login');
    resetFormState();
  };
  
  const handleErrorRetry = () => {
      setError('');
      setPassword('');
      setConfirmPassword('');
  };

  const menuItems = [
    { label: 'Profile', icon: User, action: () => router.push('/my-profile') },
    { label: 'Continue Watching', icon: History, action: () => router.push('/my-profile#watchlist') },
    { label: 'Watch List', icon: Heart, action: () => router.push('/my-profile#favorites') },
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
        if (!isOpen) {
          resetFormState();
          setMode('login');
        }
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
          
          {error ? (
              <div className="py-4">
                 <ErrorComponent message={error} onRetry={handleErrorRetry} />
              </div>
          ) : success ? (
             <div className="text-center text-green-400 text-sm p-3 bg-green-900/20 border border-green-700/50 rounded-md">{success}</div>
          ) : (
            <>
              <form onSubmit={handleSubmit} id="auth-form" className="space-y-4 w-full pt-2">
                {mode === 'register' && (
                  <div className="space-y-2">
                    <Label htmlFor="username-register" className="text-gray-300">Username</Label>
                    <Input id="username-register" value={username} onChange={(e) => setUsername(e.target.value)} className="bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914]" placeholder="Choose a username" required disabled={isLoading} />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300">Email Address</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914]" placeholder="you@example.com" required disabled={isLoading} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-300">Password</Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="bg-gray-800/50 border-gray-600 text-white pr-10 focus:border-[#E50914]" placeholder="••••••••" required disabled={isLoading} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white" disabled={isLoading}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                  </div>
                  {mode === 'login' && (
                    <div className="text-right">
                      <Link href="/forgot-password" className="text-xs text-gray-400 hover:text-white">Forgot password?</Link>
                    </div>
                  )}
                </div>
                {mode === 'register' && (
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-gray-300">Confirm Password</Label>
                     <div className="relative">
                        <Input id="confirm-password" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="bg-gray-800/50 border-gray-600 text-white pr-10 focus:border-[#E50914]" placeholder="••••••••" required disabled={isLoading} />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white" disabled={isLoading}>{showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                    </div>
                  </div>
                )}
              </form>

              <DialogFooter className="flex-col sm:flex-row sm:justify-between sm:items-center pt-4 gap-4">
                <Button type="submit" form="auth-form" className="w-full sm:w-auto bg-[#E50914] hover:bg-[#E50914]/90 text-white font-medium py-2.5 px-10 disabled:opacity-50 order-1" disabled={isLoading}>
                  {isLoading ? <><Loader2 className="h-5 w-5 animate-spin mr-2" />{mode === 'login' ? 'Signing In...' : 'Creating...'}</> : (mode === 'login' ? 'Sign In' : 'Create Account')}
                </Button>
                <div className="text-center sm:text-right order-2">
                  <button onClick={handleModeSwitch} className="font-semibold text-sm text-[#E50914] hover:text-[#E50914]/80 disabled:opacity-50" disabled={isLoading}>
                    {mode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                  </button>
                </div>
              </DialogFooter>
            </>
          )}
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

