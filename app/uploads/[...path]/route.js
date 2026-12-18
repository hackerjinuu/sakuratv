import { proxyToBackend } from '@/lib/backendProxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handler = (request) => proxyToBackend(request);

export { handler as GET, handler as HEAD };
