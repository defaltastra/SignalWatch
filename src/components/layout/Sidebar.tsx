import { motion } from 'framer-motion'
import {
  Activity,
  Bell,
  ChevronRight,
  GitBranch,
  LayoutDashboard,
  Radio,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { useNetwork } from '@/context/NetworkContext'
import { cn } from '@/lib/utils'
import type { AppPage } from '@/types/network'

interface NavItem {
  id: AppPage
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
  accent?: boolean
}

export function SignalWatchLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4A0A7]/30 bg-gradient-to-br from-[#713047] via-[#4D2235] to-[#292033] shadow-[0_0_24px_-4px_rgba(166,77,101,0.65)]">
        <svg
          viewBox="0 0 28 28"
          className="h-5 w-5 text-[#F5EFF2]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 16.5H8.2L10.8 9.5L14.4 20.5L17.8 12.2L20.1 16.5H24"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14.4" cy="5.2" r="2" fill="#D4A0A7" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#10121D] bg-emerald-400" />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-[#F5EFF2]">
              Signal<span className="text-[#D4A0A7]">Watch</span>
            </span>
          </div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#9D93A8]">
            Telecom NOC v2.4
          </p>
        </div>
      )}
    </div>
  )
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean
  onCloseMobile: () => void
}) {
  const { activePage, setActivePage, alerts, kpis } = useNetwork()

  const activeAlertCount = alerts.filter((a) => a.status === 'active').length
  const criticalCount = alerts.filter(
    (a) => a.status === 'active' && a.severity === 'critical'
  ).length

  const primaryNav: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'topology', label: 'Network Topology', icon: GitBranch },
    { id: 'monitoring', label: 'Monitoring', icon: Activity },
    { id: 'simulator', label: 'Fault Simulator', icon: ShieldAlert, accent: true },
    {
      id: 'alerts',
      label: 'Alerts & Events',
      icon: Bell,
      badge: activeAlertCount > 0 ? activeAlertCount : undefined,
    },
  ]

  const secondaryNav: NavItem[] = [
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'creators', label: 'Creators', icon: Users },
  ]

  const handleNavigate = (page: AppPage) => {
    setActivePage(page)
    onCloseMobile()
  }

  const sidebarContent = (
    <aside className="flex h-full w-64 flex-col border-r border-[#D4A0A7]/12 bg-[#131421]/95 backdrop-blur-xl">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#D4A0A7]/10 px-5 py-4">
        <SignalWatchLogo />
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#9D93A8] hover:bg-[#292033] hover:text-[#F5EFF2] lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Telemetry pulse mini-banner */}
      <div className="mx-3.5 mt-4 rounded-xl border border-[#D4A0A7]/14 bg-gradient-to-r from-[#292033]/85 to-[#1B1C2B]/85 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="h-3.5 w-3.5 text-[#D4A0A7]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4A0A7]">
              Core Mesh
            </span>
          </div>
          <span className="font-mono text-[11px] text-emerald-300">
            {kpis ? `${kpis.healthScore}%` : '—'}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#10121D]">
          <motion.div
            className={cn(
              'h-full rounded-full',
              (kpis?.healthScore ?? 100) >= 85
                ? 'bg-gradient-to-r from-[#713047] via-[#A64D65] to-emerald-400'
                : (kpis?.healthScore ?? 100) >= 65
                ? 'bg-gradient-to-r from-[#713047] to-amber-400'
                : 'bg-gradient-to-r from-[#713047] to-rose-500'
            )}
            initial={false}
            animate={{ width: `${kpis?.healthScore ?? 95}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9D93A8]/70">
          Operations
        </p>
        <nav className="space-y-1">
          {primaryNav.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={cn(
                  'group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer',
                  isActive
                    ? 'text-[#F5EFF2]'
                    : 'text-[#9D93A8] hover:bg-[#292033]/55 hover:text-[#F5EFF2]'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#D4A0A7]/25 bg-gradient-to-r from-[#713047]/65 via-[#713047]/35 to-[#292033]/80 shadow-[0_6px_20px_-8px_rgba(166,77,101,0.75)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={cn(
                      'h-4 w-4 transition-colors',
                      isActive
                        ? 'text-[#D4A0A7]'
                        : item.accent
                        ? 'text-[#A64D65] group-hover:text-[#D4A0A7]'
                        : 'text-[#9D93A8] group-hover:text-[#D4A0A7]'
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <span
                    className={cn(
                      'relative z-10 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                      criticalCount > 0
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-[#713047]/60 text-[#D4A0A7] border border-[#D4A0A7]/25'
                    )}
                  >
                    {item.badge}
                  </span>
                ) : (
                  isActive && (
                    <ChevronRight className="relative z-10 h-3.5 w-3.5 text-[#D4A0A7]" />
                  )
                )}
              </button>
            )
          })}
        </nav>

        <p className="mb-2 mt-6 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9D93A8]/70">
          Platform
        </p>
        <nav className="space-y-1">
          {secondaryNav.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={cn(
                  'group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 cursor-pointer',
                  isActive
                    ? 'text-[#F5EFF2]'
                    : 'text-[#9D93A8] hover:bg-[#292033]/55 hover:text-[#F5EFF2]'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#D4A0A7]/25 bg-gradient-to-r from-[#713047]/65 via-[#713047]/35 to-[#292033]/80 shadow-[0_6px_20px_-8px_rgba(166,77,101,0.75)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon
                    className={cn(
                      'h-4 w-4 transition-colors',
                      isActive
                        ? 'text-[#D4A0A7]'
                        : 'text-[#9D93A8] group-hover:text-[#D4A0A7]'
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'creators' && (
                  <Sparkles className="relative z-10 h-3.5 w-3.5 text-[#D4A0A7]/70" />
                )}
              </button>
            )
          })}
        </nav>
      </div>

      {/* User / NOC Operator Footer */}
      <div className="border-t border-[#D4A0A7]/10 p-3.5">
        <button
          type="button"
          onClick={() => handleNavigate('creators')}
          className="flex w-full items-center gap-3 rounded-xl border border-[#D4A0A7]/12 bg-[#1B1C2B]/85 p-2.5 text-left transition hover:border-[#D4A0A7]/30 hover:bg-[#292033]/75 cursor-pointer"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#713047] to-[#A64D65] font-semibold text-xs text-[#F5EFF2]">
            SW
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#1B1C2B] bg-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F5EFF2]">
              NOC Shift Lead
            </p>
            <p className="truncate text-[11px] text-[#9D93A8]">
              Oussama E. &amp; Racha A.
            </p>
          </div>
        </button>
      </div>
    </aside>
  )

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block lg:shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  )
}
