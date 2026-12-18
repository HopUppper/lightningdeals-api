import React from 'react';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`skeleton-shimmer rounded-lg ${className}`}
  />
);

export const MetricsGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div
    aria-busy="true"
    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
  >
    <span className="sr-only">Loading metrics, please wait...</span>
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        aria-hidden="true"
        className="bg-white border border-zinc-200/80 rounded-2xl p-5 space-y-3 shadow-[0_1px_2px_rgba(24,24,27,0.03)]"
      >
        <div className="flex items-center justify-between">
          <SkeletonBlock className="h-3 w-24 rounded" />
          <SkeletonBlock className="h-4 w-4 rounded-md" />
        </div>
        <SkeletonBlock className="h-7 w-28 rounded-md" />
        <SkeletonBlock className="h-3 w-36 rounded" />
      </div>
    ))}
  </div>
);

export const CardsGridSkeleton: React.FC<{ count?: number; cols?: 2 | 3 }> = ({
  count = 6,
  cols = 3,
}) => (
  <div
    aria-busy="true"
    className={`grid grid-cols-1 ${
      cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
    } gap-5`}
  >
    <span className="sr-only">Loading cards, please wait...</span>
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        aria-hidden="true"
        className="bg-white border border-zinc-200/80 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(24,24,27,0.03)]"
      >
        <div className="flex items-center justify-between">
          <SkeletonBlock className="h-5 w-28 rounded-full" />
          <SkeletonBlock className="h-4 w-16 rounded" />
        </div>
        <div className="space-y-2">
          <SkeletonBlock className="h-6 w-44 rounded-md" />
          <SkeletonBlock className="h-3.5 w-full rounded" />
          <SkeletonBlock className="h-3.5 w-4/5 rounded" />
        </div>
        <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
          <SkeletonBlock className="h-6 w-20 rounded-md" />
          <SkeletonBlock className="h-9 w-28 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

export const TableRowsSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <div
    aria-busy="true"
    className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(24,24,27,0.03)]"
  >
    <span className="sr-only">Loading table data, please wait...</span>
    <div aria-hidden="true" className="divide-y divide-zinc-100">
      <div className="px-5 py-3.5 bg-[#fafaf9] flex items-center gap-4">
        <SkeletonBlock className="h-3 w-28 rounded" />
        <SkeletonBlock className="h-3 w-24 rounded" />
        <SkeletonBlock className="h-3 w-20 rounded ml-auto" />
        <SkeletonBlock className="h-3 w-16 rounded" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center gap-4">
          <div className="space-y-1.5 flex-1">
            <SkeletonBlock className="h-4 w-44 rounded" />
            <SkeletonBlock className="h-3 w-28 rounded" />
          </div>
          <SkeletonBlock className="h-5 w-20 rounded-full hidden sm:block" />
          <SkeletonBlock className="h-4 w-24 rounded hidden md:block" />
          <SkeletonBlock className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

export const PublicPageSkeleton: React.FC = () => (
  <div aria-busy="true" className="min-h-screen bg-[#fafaf9]">
    <span className="sr-only">Loading LightningAPI page, please wait...</span>
    {/* Header skeleton matching SiteHeader */}
    <div aria-hidden="true" className="h-16 border-b border-zinc-200/80 bg-white/90 px-4 sm:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <SkeletonBlock className="h-8 w-8 rounded-xl" />
        <SkeletonBlock className="h-5 w-28 rounded" />
      </div>
      <div className="hidden md:flex items-center gap-5">
        <SkeletonBlock className="h-3.5 w-16 rounded" />
        <SkeletonBlock className="h-3.5 w-16 rounded" />
        <SkeletonBlock className="h-3.5 w-16 rounded" />
        <SkeletonBlock className="h-3.5 w-16 rounded" />
      </div>
      <div className="flex items-center gap-2.5">
        <SkeletonBlock className="h-8 w-16 rounded-lg" />
        <SkeletonBlock className="h-8 w-24 rounded-lg" />
      </div>
    </div>

    {/* Main body skeleton */}
    <div aria-hidden="true" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-2xl space-y-4">
        <SkeletonBlock className="h-6 w-40 rounded-full" />
        <SkeletonBlock className="h-10 w-full max-w-lg rounded-xl" />
        <SkeletonBlock className="h-4 w-full max-w-md rounded" />
      </div>
      <CardsGridSkeleton count={6} cols={3} />
    </div>
  </div>
);

export const DashboardRouteSkeleton: React.FC = () => (
  <div aria-busy="true" className="min-h-screen bg-[#fafaf9] flex">
    <span className="sr-only">Loading customer dashboard, please wait...</span>
    {/* Sidebar skeleton */}
    <aside aria-hidden="true" className="hidden lg:flex w-64 shrink-0 border-r border-zinc-200/80 bg-white p-5 flex-col gap-5">
      <div className="flex items-center gap-2.5 pb-2">
        <SkeletonBlock className="h-8 w-8 rounded-xl" />
        <SkeletonBlock className="h-5 w-32 rounded" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-9 w-full rounded-xl" />
        ))}
      </div>
    </aside>

    {/* Content area */}
    <div aria-hidden="true" className="flex-1 min-w-0">
      <div className="h-16 border-b border-zinc-200/80 bg-white px-6 flex items-center justify-between">
        <SkeletonBlock className="h-5 w-40 rounded" />
        <SkeletonBlock className="h-8 w-28 rounded-full" />
      </div>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-56 rounded-lg" />
          <SkeletonBlock className="h-4 w-80 rounded" />
        </div>
        <MetricsGridSkeleton count={4} />
        <TableRowsSkeleton rows={5} />
      </div>
    </div>
  </div>
);

export const AdminRouteSkeleton: React.FC = () => (
  <div aria-busy="true" className="min-h-screen bg-[#fafaf9] flex">
    <span className="sr-only">Loading admin console, please wait...</span>
    <aside aria-hidden="true" className="hidden lg:flex w-64 shrink-0 border-r border-zinc-200/80 bg-white p-5 flex-col gap-4">
      <div className="flex items-center gap-2.5 pb-2">
        <SkeletonBlock className="h-8 w-8 rounded-xl" />
        <SkeletonBlock className="h-5 w-36 rounded" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-8 w-full rounded-lg" />
        ))}
      </div>
    </aside>

    <div aria-hidden="true" className="flex-1 min-w-0">
      <div className="h-16 border-b border-zinc-200/80 bg-white px-6 flex items-center justify-between">
        <SkeletonBlock className="h-9 w-64 rounded-xl" />
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-8 w-24 rounded-lg" />
          <SkeletonBlock className="h-8 w-20 rounded-lg" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-52 rounded-lg" />
            <SkeletonBlock className="h-3.5 w-72 rounded" />
          </div>
          <SkeletonBlock className="h-9 w-32 rounded-xl" />
        </div>
        <MetricsGridSkeleton count={4} />
        <TableRowsSkeleton rows={6} />
      </div>
    </div>
  </div>
);

export const RoutePageSkeleton: React.FC = () => {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (path.startsWith('/deez')) {
    return <AdminRouteSkeleton />;
  }
  if (path.startsWith('/dashboard')) {
    return <DashboardRouteSkeleton />;
  }
  return <PublicPageSkeleton />;
};
