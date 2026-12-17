import HomePage from '@/components/home/HomePage';
import { API_URL } from '@/lib/config';

// Regenerate the public homepage in the background. No viewer credentials
// or account-specific lists should enter the shared HTML.
export const revalidate = 120;

async function publicDashboard() {
  const origin = (process.env.BACKEND_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');
  const api = API_URL.startsWith('/') ? origin + API_URL : API_URL;
  try {
    const response = await fetch(api + '/home/dashboard', {
      credentials: 'omit',
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 120 },
    });
    if (!response.ok) return null;
    const data = await response.json();
    const { trending, latest, topRated, popular } = data.results || data;
    if (![trending, latest, topRated, popular].every(Array.isArray)) return null;
    return { trending, latest, topRated, popular };
  } catch {
    // A cold or unavailable API at build time can still recover in the client.
    return null;
  }
}

export default async function Page() {
  return <HomePage initialDashboard={await publicDashboard()} />;
}
