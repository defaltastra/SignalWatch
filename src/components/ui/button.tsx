import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A0A7]/50 disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#713047] to-[#A64D65] text-[#F5EFF2] shadow-[0_6px_20px_-6px_rgba(166,77,101,0.7)] hover:brightness-110 border border-[#D4A0A7]/25',
        secondary:
          'bg-[#292033] text-[#F5EFF2] border border-[#D4A0A7]/20 hover:bg-[#342742] hover:border-[#D4A0A7]/35',
        outline:
          'bg-transparent text-[#D4A0A7] border border-[#D4A0A7]/25 hover:bg-[#292033]/70 hover:text-[#F5EFF2]',
        ghost:
          'text-[#9D93A8] hover:bg-[#292033]/70 hover:text-[#F5EFF2]',
        destructive:
          'bg-rose-500/15 text-rose-300 border border-rose-500/35 hover:bg-rose-500/25',
        warning:
          'bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25',
        success:
          'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-lg px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'
