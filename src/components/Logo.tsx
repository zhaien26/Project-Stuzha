import { cn } from '../lib/format';

/** The Project Stuzha mark: an ice-crystal snowflake around a four-point star, on a deep navy tile. */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      decoding="async"
      draggable={false}
      className={cn('shrink-0 select-none', className)}
    />
  );
}
