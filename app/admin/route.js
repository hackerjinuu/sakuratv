import { proxyToBackend } from '@/lib/backendProxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = (request) => proxyToBackend(request, '/admin');
export const HEAD = (request) => proxyToBackend(request, '/admin');
