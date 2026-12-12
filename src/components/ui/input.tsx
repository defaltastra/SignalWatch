import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-[#D4A0A7]/18 bg-[#10121D]/85 px-3 py-1.5 text-sm text-[#F5EFF2] placeholder:text-[#9D93A8]/65 transition-colors focus-visible:outline-none focus-visible:border-[#A64D65] focus-visible:ring-2 focus-visible:ring-[#A64D65]/25 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
})
Input.displayName = 'Input'
