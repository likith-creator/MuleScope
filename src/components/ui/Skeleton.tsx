import { cn } from '../../lib/cn';

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  className?: string;
}

function toCssSize(value: string | number | undefined): string | undefined {
  return typeof value === 'number' ? `${value}px` : value;
}

export function Skeleton({ width, height, className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-shimmer rounded-lg bg-[length:200%_100%]',
        'bg-[linear-gradient(90deg,rgba(255,255,255,0.04)_25%,rgba(255,255,255,0.12)_50%,rgba(255,255,255,0.04)_75%)]',
        className,
      )}
      style={{ width: toCssSize(width), height: toCssSize(height) }}
    />
  );
}
