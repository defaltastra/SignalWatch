import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ChevronRight,
  Clock,
  GitBranch,
  Menu,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useNetwork } from '@/context/NetworkContext'
import { cn, formatRelativeTime } from '@/lib/utils'
import type { AppPage, TopologyScenarioId } from '@/types/network'

const PAGE_TITLES: Record<AppPage, { title: string; subtitle: string }> = {
  overview: {
    title: 'Network Overview',
    subtitle: 'Real-time carrier telemetry, SLA availability & incident posture',
  },
  topology: {
    title: 'Network Topology',
    subtitle: 'Interactive multi-tier mesh graph & optical/RF link state',
  },
  monitoring: {
    title: 'Live Monitoring',
    subtitle: 'Streaming performance metrics, signal SNR & managed device inventory',
  },
  simulator: {
    title: 'Fault Simulator',
    subtitle: 'Controlled chaos engineering for telecom resilience validation',
  },
  alerts: {
    title: 'Alerts & Events',
    subtitle: 'Incident triage queue, severity filtering & operational audit log',
  },
  settings: {
    title: 'NOC Settings',
    subtitle: 'Telemetry cadence, alert thresholds & FastAPI endpoint profile',
  },
  creators: {
    title: 'Creators & Architecture',
    subtitle: 'Engineering team behind the SignalWatch NOC platform',
  },
}

export function TopNavbar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    activePage,
    setActivePage,
    scenario,
    scenarios,
    switchScenario,
    kpis,
    alerts,
    settings,
    updateSettings,
    acknowledgeAlert,
  } = useNetwork()

  const [now, setNow] = useState(() => new Date())
  const [notifOpen, setNotifOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const pageMeta = PAGE_TITLES[activePage]
  const activeAlerts = alerts.filter((a) => a.status === 'active')
  const criticalAlerts = activeAlerts.filter((a) => a.severity === 'critical')

  const globalStatus =
    (kpis?.offlineDevices ?? 0) > 0 || criticalAlerts.length > 0
      ? {
          label: 'Critical Incident',
          cls: 'border-rose-500/40 bg-rose-500/12 text-rose-300',
          dot: 'bg-rose-500',
          Icon: ShieldAlert,
        }
      : (kpis?.warningDevices ?? 0) > 0 || activeAlerts.length > 0
      ? {
          label: 'Degraded Watch',
          cls: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
          dot: 'bg-amber-400',
          Icon: AlertTriangle,
        }
      : {
          label: 'All Systems Nominal',
          cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
          dot: 'bg-emerald-400',
          Icon: ShieldCheck,
        }

  const StatusIcon = globalStatus.Icon

  const dateFormatted = now.toLocaleDateString([], {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
  const timeFormatted = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  return (
    <header className="sticky top-0 z-30 border-b border-[#D4A0A7]/12 bg-[#10121D]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: mobile menu + breadcrumb + page title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-lg border border-[#D4A0A7]/18 bg-[#1B1C2B] p-2 text-[#D4A0A7] hover:bg-[#292033] lg:hidden cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9D93A8]">
              <span>SignalWatch</span>
              <ChevronRight className="h-3 w-3 text-[#A64D65]" />
              <span className="text-[#D4A0A7]">{pageMeta.title}</span>
            </div>
            <div className="flex items-baseline gap-3">
              <h1 className="text-base font-semibold tracking-tight text-[#F5EFF2] sm:text-lg">
                {pageMeta.title}
              </h1>
              <span className="hidden text-xs text-[#9D93A8] xl:inline">
                {pageMeta.subtitle}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Scenario selector, Global status, live pulse, notifications, clock */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Active Topology Scenario Selector */}
          <div className="hidden items-center gap-1.5 rounded-xl border border-[#D4A0A7]/18 bg-[#1B1C2B]/90 px-2.5 py-1 md:inline-flex">
            <GitBranch className="h-3.5 w-3.5 text-[#D4A0A7]" />
            <select
              value={scenario.id}
              onChange={(e) =>
                void switchScenario(e.target.value as TopologyScenarioId)
              }
              className="bg-transparent text-xs font-medium text-[#F5EFF2] focus:outline-none cursor-pointer"
              aria-label="Select network topology scenario"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#1B1C2B] text-[#F5EFF2]">
                  {s.shortName} ({s.deviceCount} nodes)
                </option>
              ))}
            </select>
          </div>

          {/* Global Network Status Indicator */}
          <div
            className={cn(
              'hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium md:inline-flex',
              globalStatus.cls
            )}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            <span>{globalStatus.label}</span>
          </div>

          {/* Live Monitoring Indicator */}
          <button
            type="button"
            onClick={() =>
              void updateSettings({ liveUpdatesEnabled: !settings.liveUpdatesEnabled })
            }
            title={
              settings.liveUpdatesEnabled
                ? 'Live telemetry active — click to pause'
                : 'Telemetry paused — click to resume'
            }
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
              settings.liveUpdatesEnabled
                ? 'border-[#A64D65]/45 bg-[#713047]/30 text-[#F5EFF2] hover:bg-[#713047]/45'
                : 'border-white/15 bg-[#1B1C2B] text-[#9D93A8] hover:text-[#F5EFF2]'
            )}
          >
            <span className="relative flex h-2 w-2">
              {settings.liveUpdatesEnabled && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D4A0A7] opacity-75" />
              )}
              <span
                className={cn(
                  'relative inline-flex h-2 w-2 rounded-full',
                  settings.liveUpdatesEnabled ? 'bg-[#D4A0A7]' : 'bg-[#9D93A8]'
                )}
              />
            </span>
            <Radio className="hidden h-3.5 w-3.5 text-[#D4A0A7] sm:inline" />
            <span className="hidden sm:inline">
              {settings.liveUpdatesEnabled ? 'Live' : 'Paused'}
            </span>
            {settings.liveUpdatesEnabled ? (
              <Pause className="h-3 w-3 text-[#D4A0A7]/80" />
            ) : (
              <Play className="h-3 w-3 text-[#9D93A8]" />
            )}
          </button>

          {/* Notification Bell & Popover */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4A0A7]/18 bg-[#1B1C2B] text-[#D4A0A7] transition hover:border-[#A64D65] hover:bg-[#292033] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {activeAlerts.length > 0 && (
                <span
                  className={cn(
                    'absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold text-white',
                    criticalAlerts.length > 0 ? 'bg-rose-500' : 'bg-[#A64D65]'
                  )}
                >
                  {activeAlerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-xl border border-[#D4A0A7]/22 bg-[#1B1C2B]/98 p-3 shadow-2xl backdrop-blur-xl sm:w-96">
                <div className="mb-2.5 flex items-center justify-between border-b border-[#D4A0A7]/12 pb-2">
                  <div>
                    <p className="text-xs font-semibold text-[#F5EFF2]">
                      Active NOC Alerts
                    </p>
                    <p className="text-[11px] text-[#9D93A8]">
                      {activeAlerts.length} unacknowledged incident(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false)
                      setActivePage('alerts')
                    }}
                    className="text-[11px] font-medium text-[#D4A0A7] hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>

                {activeAlerts.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#9D93A8]">
                    No active alerts. Network is healthy.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {activeAlerts.slice(0, 5).map((alert) => (
                      <div
                        key={alert.id}
                        className="rounded-lg border border-[#D4A0A7]/12 bg-[#10121D]/75 p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                              alert.severity === 'critical'
                                ? 'bg-rose-500/20 text-rose-300'
                                : alert.severity === 'warning'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-[#713047]/40 text-[#D4A0A7]'
                            )}
                          >
                            {alert.severity}
                          </span>
                          <span className="font-mono text-[10px] text-[#9D93A8]">
                            {formatRelativeTime(alert.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[#F5EFF2]">
                          {alert.title}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-[11px] text-[#D4A0A7]">
                            {alert.deviceName}
                          </span>
                          <button
                            type="button"
                            onClick={() => void acknowledgeAlert(alert.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4A0A7]/20 bg-[#292033] px-2 py-0.5 text-[10px] font-medium text-[#F5EFF2] hover:bg-[#713047]/60 cursor-pointer"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Ack
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Current Date & Time */}
          <div className="hidden items-center gap-2 rounded-xl border border-[#D4A0A7]/15 bg-[#1B1C2B]/90 px-3 py-1.5 xl:flex">
            <Clock className="h-3.5 w-3.5 text-[#D4A0A7]" />
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[#9D93A8]">{dateFormatted}</span>
              <span className="text-[#D4A0A7]/40">|</span>
              <span className="font-medium text-[#F5EFF2]">{timeFormatted}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
