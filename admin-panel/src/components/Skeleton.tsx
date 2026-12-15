// Grey placeholders shown while data is still arriving, so screens never look empty or jump
import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span aria-hidden className={`block animate-pulse rounded-md bg-slate-200/80 ${className}`} />
);

/** a row of stat tiles */
export const SkeletonTiles: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" role="status" aria-label="Loading">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-7 w-20" />
        <Skeleton className="mt-2 h-3 w-28" />
      </div>
    ))}
  </div>
);

/** a card with list rows */
export const SkeletonList: React.FC<{ rows?: number; title?: boolean; avatar?: boolean }> = ({ rows = 5, title = true, avatar = true }) => (
  <div className="rounded-2xl border border-slate-200 bg-white shadow-sm" role="status" aria-label="Loading">
    {title && (
      <div className="border-b border-slate-100 px-5 py-4">
        <Skeleton className="h-4 w-40" />
      </div>
    )}
    <ul className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 px-5 py-3.5">
          {avatar && <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />}
          <div className="min-w-0 flex-1">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="mt-2 h-3 w-3/5" />
          </div>
          <Skeleton className="h-4 w-14" />
        </li>
      ))}
    </ul>
  </div>
);

/** while a page's code is downloading */
export const PageSkeleton: React.FC = () => (
  <div className="space-y-6" role="status" aria-label="Loading">
    <div>
      <Skeleton className="h-3 w-28" />
      <Skeleton className="mt-2 h-7 w-56" />
      <Skeleton className="mt-2 h-3.5 w-72 max-w-full" />
    </div>
    <SkeletonTiles />
    <SkeletonList rows={4} />
  </div>
);
