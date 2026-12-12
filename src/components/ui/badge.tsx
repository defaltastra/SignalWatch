import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#D4A0A7]/25 bg-[#713047]/35 text-[#D4A0A7]',
        secondary: 'border-[#D4A0A7]/15 bg-[#292033] text-[#F5EFF2]',
        online: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
        warning: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
        critical: 'border-rose-500/35 bg-rose-500/14 text-rose-300',
        info: 'border-[#A64D65]/40 bg-[#713047]/25 text-[#D4A0A7]',
        muted: 'border-white/10 bg-white/5 text-[#9D93A8]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
