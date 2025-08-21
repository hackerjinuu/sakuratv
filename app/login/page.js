'use client';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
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

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Store state and actions
  const { isLoggedIn, user, login, logout, register } = useProfileStore();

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
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password) => {
    return password.length >= 8;
  };

  const validateForm = () => {
    if (mode === 'login') {
      if (!email || !password) {
        setError('Please fill in all fields');
        return false;
      }
      if (!validateEmail(email)) {
        setError('Please enter a valid email address');
        return false;
      }
    } else {
      if (!username || !email || !password || !confirmPassword) {
        setError('Please fill in all fields');
        return false;
      }
      if (username.length < 3) {
        setError('Username must be at least 3 characters long');
        return false;
      }
      if (!validateEmail(email)) {
        setError('Please enter a valid email address');
        return false;
      }
      if (!validatePassword(password)) {
        setError('Password must be at least 8 characters long');
        return false;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return false;
      }
    }
    return true;
  };

  // Login submission handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setIsLoading(true);
    
    try {
      await login(email, password);
      setSuccess('Login successful! Welcome back.');
      setTimeout(() => {
        setDialogOpen(false);
        resetFormState();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  // Registration submission handler
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) return;

    setIsLoading(true);
    
    try {
      await register(username, email, password, confirmPassword);
      setSuccess('Account created successfully! Welcome to our platform.');
      setTimeout(() => {
        setDialogOpen(false);
        resetFormState();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModeSwitch = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    resetFormState();
  };

  const menuItems = [
    { label: 'Profile', icon: User, action: () => router.push('/my-profile') },
    { label: 'Continue Watching', icon: History, action: () => router.push('/my-profile') },
    { label: 'Watch List', icon: Heart, action: () => router.push('/my-profile') },
    { label: 'Notifications', icon: Bell, action: () => router.push('/my-profile') },
    { label: 'MAL Import / Export', icon: FileCog, action: () => router.push('/my-profile') },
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
          setMode('login'); // Reset to login mode when closing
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
              {mode === 'login' ? (
                <>
                  <LogIn className="h-6 w-6 text-[#E50914]" />
                  Sign In
                </>
              ) : (
                <>
                  <UserPlus className="h-6 w-6 text-[#E50914]" />
                  Create Account
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {mode === 'login' 
                ? 'Welcome back! Please sign in to your account.'
                : 'Join our community and start your anime adventure today.'}
            </DialogDescription>
          </DialogHeader>
          
          {success && (
            <div className="text-center text-green-400 text-sm p-3 bg-green-900/20 border border-green-700/50 rounded-md flex items-center gap-2">
              <div className="h-2 w-2 bg-green-400 rounded-full"></div>
              {success}
            </div>
          )}

          {error && (
            <div className="text-center text-red-400 text-sm p-3 bg-red-900/20 border border-red-700/50 rounded-md flex items-center gap-2">
              <div className="h-2 w-2 bg-red-400 rounded-full"></div>
              {error}
            </div>
          )}
          
          <div className="w-full pt-2">
          {mode === 'login' ? (
            <form onSubmit={handleLogin} id="login-form" className="space-y-4 w-full">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-login" className="text-gray-300 font-medium">Email Address</Label>
                  <Input 
                    id="email-login" 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    className="bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                    placeholder="Enter your email"
                    required 
                    disabled={isLoading} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-login" className="text-gray-300 font-medium">Password</Label>
                  <div className="relative">
                    <Input 
                      id="password-login" 
                      type={showPassword ? "text" : "password"} 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      className="bg-gray-800/50 border-gray-600 text-white pr-10 focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                      placeholder="Enter your password"
                      required 
                      disabled={isLoading} 
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)} 
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white transition-colors" 
                      disabled={isLoading}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} id="register-form" className="space-y-4 w-full">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username-register" className="text-gray-300 font-medium">Username</Label>
                  <Input 
                    id="username-register" 
                    value={username} 
                    onChange={(e) => setUsername(e.target.value)} 
                    className="bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                    placeholder="Choose a username"
                    required 
                    disabled={isLoading} 
                  />
                  <p className="text-xs text-gray-500">At least 3 characters</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-register" className="text-gray-300 font-medium">Email Address</Label>
                  <Input 
                    id="email-register" 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    className="bg-gray-800/50 border-gray-600 text-white focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                    placeholder="Enter your email"
                    required 
                    disabled={isLoading} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password-register" className="text-gray-300 font-medium">Password</Label>
                  <div className="relative">
                    <Input 
                      id="password-register" 
                      type={showPassword ? "text" : "password"} 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      className="bg-gray-800/50 border-gray-600 text-white pr-10 focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                      placeholder="Create a password"
                      required 
                      disabled={isLoading} 
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)} 
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white transition-colors" 
                      disabled={isLoading}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">At least 8 characters</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-gray-300 font-medium">Confirm Password</Label>
                  <div className="relative">
                    <Input 
                      id="confirm-password" 
                      type={showConfirmPassword ? "text" : "password"} 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      className="bg-gray-800/50 border-gray-600 text-white pr-10 focus:border-[#E50914] focus:ring-[#E50914]/20 transition-colors" 
                      placeholder="Confirm your password"
                      required 
                      disabled={isLoading} 
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)} 
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white transition-colors" 
                      disabled={isLoading}
                    >
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
          </div>

          <DialogFooter className="flex-col sm:flex-row sm:justify-between sm:items-center pt-4 gap-4">
            <Button 
              type="submit" 
              form={mode === 'login' ? 'login-form' : 'register-form'} 
              className="w-full sm:w-auto bg-[#E50914] hover:bg-[#E50914]/90 text-white font-medium py-2.5 px-10 transition-all duration-200 disabled:opacity-50 order-1" 
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {mode === 'login' ? 'Signing In...' : 'Creating...'}
                </div>
              ) : (
                mode === 'login' ? 'Sign In' : 'Create Account'
              )}
            </Button>
            
            <div className="text-center sm:text-right order-2">
              <p className="text-sm text-gray-400 mb-1">
                {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
              </p>
              <button 
                type="button"
                onClick={handleModeSwitch} 
                className="font-semibold text-[#E50914] hover:text-[#E50914]/80 transition-colors disabled:opacity-50"
                disabled={isLoading}
              >
                {mode === 'login' ? 'Create New Account' : 'Sign In Instead'}
              </button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Logged-in user profile dropdown
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:ring-2 hover:ring-[#E50914]/20 transition-all duration-200">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user?.profileImage || 'https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg'} alt="User Profile" />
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
               <AvatarImage src={user?.profileImage || 'https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg'} alt="User Profile" />
               <AvatarFallback className="bg-[#E50914] text-white font-semibold">
                 {user?.username?.substring(0, 2).toUpperCase() || 'U'}
               </AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium leading-none text-white">{user?.username || 'Guest User'}</p>
                {user?.role === 'admin' && (
                  <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Shield size={10} /> ADMIN
                  </span>
                )}
              </div>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-700" />
        <DropdownMenuGroup>
          {menuItems.map((item) => (
            <DropdownMenuItem 
              key={item.label} 
              onClick={item.action} 
              className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white rounded-md transition-colors"
            >
              <item.icon className="mr-3 h-5 w-5 text-gray-400" />
              <span>{item.label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-gray-700" />
        <DropdownMenuItem 
          onClick={() => router.push('/settings')} 
          className="cursor-pointer h-10 focus:bg-[#2C2C2C] focus:text-white rounded-md transition-colors"
        >
          <Settings className="mr-3 h-5 w-5 text-gray-400" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={logout} 
          className="cursor-pointer h-10 justify-between focus:bg-red-900/40 focus:text-red-400 rounded-md transition-colors"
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
