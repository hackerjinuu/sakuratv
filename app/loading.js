import Header from '@/components/Header';
import { SkeletonPage } from '@/components/Skeletons';

// Shown by Next.js while the next page's code loads during navigation,
// instead of a blank screen. Each page then shows its own detailed skeleton
// while its data loads.
export default function Loading() {
  return (
    <div className="min-h-screen bg-[#0B0B0B]">
      <Header />
      <SkeletonPage />
    </div>
  );
}
