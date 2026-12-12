import { AuthPage } from '@/components/account/AuthPage';

export const metadata = {
  title: 'Create Account',
  description: 'Create a free sakuraTV account to save your watchlist, favorites and progress.',
};

export default function SignupPage() {
  return <AuthPage initialMode="register" />;
}
