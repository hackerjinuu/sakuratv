import { AuthPage } from '@/components/account/AuthPage';

export const metadata = {
  title: 'Sign In',
  description: 'Sign in to sakuraTV to keep your watchlist, favorites and watch history.',
};

export default function LoginPage() {
  return <AuthPage initialMode="login" />;
}
