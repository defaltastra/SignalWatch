import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant: 'info' | 'success' | 'warning' | 'critical'
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const styles = {
            info: 'border-[#A64D65]/40 bg-[#1B1C2B]/95 text-[#D4A0A7]',
            success: 'border-emerald-500/40 bg-[#1B1C2B]/95 text-emerald-300',
            warning: 'border-amber-500/40 bg-[#1B1C2B]/95 text-amber-300',
            critical: 'border-rose-500/45 bg-[#1B1C2B]/95 text-rose-300',
          }[toast.variant]

          const Icon = {
            info: Info,
            success: CheckCircle2,
            warning: AlertTriangle,
            critical: ShieldAlert,
          }[toast.variant]

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-md',
                styles
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#F5EFF2]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#9D93A8]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="rounded-md p-1 text-[#9D93A8] transition hover:bg-white/5 hover:text-[#F5EFF2] cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
