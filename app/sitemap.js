import { SITE_URL } from '@/lib/site';

const BACKEND_ORIGIN = (process.env.BACKEND_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');

// Rebuilt at most once a day.
export const revalidate = 86400;

/** Public anime pages for the sitemap (most popular first). Empty if the API is unreachable. */
async function animeEntries() {
  try {
    // The API returns at most 100 per page; take the top 500.
    const pages = await Promise.all([1, 2, 3, 4, 5].map(async (page) => {
      const res = await fetch(`${BACKEND_ORIGIN}/api/anime/popular?page=${page}&limit=100`, { next: { revalidate } });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : (data.results || data.data || []);
    }));
    return pages.flat()
      .filter(a => typeof a?._id === 'string' && /^[a-f0-9]{24}$/i.test(a._id))
      .map(a => ({
        url: `${SITE_URL}/anime-detail?id=${a._id}`,
        lastModified: a.updatedAt ? new Date(a.updatedAt) : undefined,
        changeFrequency: 'weekly',
        priority: 0.7,
      }));
  } catch {
    return [];
  }
}

/** /sitemap.xml */
export default async function sitemap() {
  const pages = [
    { path: '', priority: 1, changeFrequency: 'daily' },
    { path: '/search', priority: 0.8, changeFrequency: 'daily' },
    { path: '/community', priority: 0.6, changeFrequency: 'daily' },
    { path: '/app', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/help', priority: 0.3, changeFrequency: 'monthly' },
    { path: '/login', priority: 0.2, changeFrequency: 'yearly' },
    { path: '/signup', priority: 0.2, changeFrequency: 'yearly' },
  ].map(p => ({ url: `${SITE_URL}${p.path}`, changeFrequency: p.changeFrequency, priority: p.priority }));
  return [...pages, ...(await animeEntries())];
}
