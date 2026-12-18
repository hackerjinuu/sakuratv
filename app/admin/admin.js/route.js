import { proxyToBackend } from '@/lib/backendProxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = (request) => proxyToBackend(request, '/admin/admin.js');
export const HEAD = (request) => proxyToBackend(request, '/admin/admin.js');
