import type { HTMLAttributes } from 'react';

type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  className?: string;
};

export function Skeleton({ className = '', ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer rounded-lg bg-gradient-to-r from-[#f4ece0] via-[#fdf6eb] to-[#f4ece0] bg-[length:200%_100%] ${className}`}
      {...props}
    />
  );
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-[20px] border border-[#efe5d7] bg-paper p-5 shadow-[0_18px_50px_rgba(72,48,20,0.09)] ${className}`}>
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="mb-2 h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="mt-5 flex items-end justify-between border-t border-[#f1e8db] pt-4">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-9 w-24 rounded-[10px]" />
      </div>
    </div>
  );
}

export function SkeletonTableRow({ cols = 4 }: { cols?: number }) {
  return (
    <tr aria-hidden="true">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="border-b border-[#f4ecdf] px-3 py-2.5">
          <Skeleton className="h-4 w-full max-w-[120px]" />
        </td>
      ))}
    </tr>
  );
}
