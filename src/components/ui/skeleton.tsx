import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-[#292033]/70 border border-[#D4A0A7]/10',
        className
      )}
    />
  )
}
