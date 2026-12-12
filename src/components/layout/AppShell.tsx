import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopNavbar } from '@/components/layout/TopNavbar'
import { Skeleton } from '@/components/ui/skeleton'
import { useNetwork } from '@/context/NetworkContext'

function DashboardLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-32 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-xl lg:col-span-4" />
        <Skeleton className="h-80 rounded-xl lg:col-span-8" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { activePage, isLoading, error, refreshSnapshot } = useNetwork()

  return (
    <div className="bg-noc-grid flex min-h-screen w-full text-[#F5EFF2]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-7">
          {error ? (
            <div className="noc-card mx-auto mt-10 max-w-lg rounded-2xl p-6 text-center">
              <p className="text-sm font-semibold text-rose-300">
                Telemetry Connection Interrupted
              </p>
              <p className="mt-1.5 text-xs text-[#9D93A8]">{error}</p>
              <button
                type="button"
                onClick={() => void refreshSnapshot()}
                className="mt-4 rounded-lg bg-[#713047] px-4 py-2 text-xs font-medium text-[#F5EFF2] hover:bg-[#A64D65] cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : isLoading ? (
            <DashboardLoadingSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
    </div>
  )
}
