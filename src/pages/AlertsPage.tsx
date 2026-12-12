import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { SeverityBadge } from '@/components/common/StatusPill'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useNetwork } from '@/context/NetworkContext'
import { cn, formatRelativeTime, formatTimeShort } from '@/lib/utils'
import type { AlertStatus, SeverityLevel } from '@/types/network'

export function AlertsPage() {
  const {
    alerts,
    events,
    acknowledgeAlert,
    resolveAlert,
    acknowledgeAllAlerts,
    inspectDeviceInTopology,
  } = useNetwork()

  const [tab, setTab] = useState<'alerts' | 'events'>('alerts')
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AlertStatus>('all')
  const [search, setSearch] = useState('')

  const summary = useMemo(
    () => ({
      active: alerts.filter((a) => a.status === 'active').length,
      critical: alerts.filter(
        (a) => a.status === 'active' && a.severity === 'critical'
      ).length,
      warning: alerts.filter(
        (a) => a.status === 'active' && a.severity === 'warning'
      ).length,
      acknowledged: alerts.filter((a) => a.status === 'acknowledged').length,
    }),
    [alerts]
  )

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      if (!q) return true
      return (
        a.title.toLowerCase().includes(q) ||
        a.deviceName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      )
    })
  }, [alerts, severityFilter, statusFilter, search])

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter((e) => {
      if (severityFilter !== 'all' && e.severity !== severityFilter) return false
      if (!q) return true
      return (
        e.title.toLowerCase().includes(q) ||
        e.deviceName.toLowerCase().includes(q) ||
        e.details.toLowerCase().includes(q)
      )
    })
  }, [events, severityFilter, search])

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Active Alerts',
            value: summary.active,
            icon: Bell,
            cls: 'text-[#D4A0A7]',
          },
          {
            label: 'Critical Incidents',
            value: summary.critical,
            icon: ShieldAlert,
            cls: summary.critical > 0 ? 'text-rose-300' : 'text-emerald-300',
          },
          {
            label: 'Active Warnings',
            value: summary.warning,
            icon: AlertTriangle,
            cls: summary.warning > 0 ? 'text-amber-300' : 'text-[#F5EFF2]',
          },
          {
            label: 'Acknowledged',
            value: summary.acknowledged,
            icon: CheckCheck,
            cls: 'text-emerald-300',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#9D93A8]">{item.label}</p>
                  <p className={cn('mt-1 font-mono text-2xl font-bold', item.cls)}>
                    {item.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A0A7]/18 bg-[#713047]/35 text-[#D4A0A7]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Filter & Triage Table */}
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('alerts')}
              className={cn(
                'rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                tab === 'alerts'
                  ? 'border-[#D4A0A7]/40 bg-[#713047]/55 text-[#F5EFF2]'
                  : 'border-[#D4A0A7]/12 bg-[#10121D] text-[#9D93A8] hover:text-[#F5EFF2]'
              )}
            >
              Alerts Queue ({alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              className={cn(
                'rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                tab === 'events'
                  ? 'border-[#D4A0A7]/40 bg-[#713047]/55 text-[#F5EFF2]'
                  : 'border-[#D4A0A7]/12 bg-[#10121D] text-[#9D93A8] hover:text-[#F5EFF2]'
              )}
            >
              Event Audit Log ({events.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#9D93A8]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by device or message..."
                className="pl-9"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) =>
                setSeverityFilter(e.target.value as 'all' | SeverityLevel)
              }
              className="h-9 rounded-lg border border-[#D4A0A7]/18 bg-[#10121D] px-3 text-xs text-[#F5EFF2] focus:border-[#A64D65] focus:outline-none"
              aria-label="Filter by severity"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Informational</option>
            </select>

            {tab === 'alerts' && (
              <>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | AlertStatus)
                  }
                  className="h-9 rounded-lg border border-[#D4A0A7]/18 bg-[#10121D] px-3 text-xs text-[#F5EFF2] focus:border-[#A64D65] focus:outline-none"
                  aria-label="Filter by alert status"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="resolved">Resolved</option>
                </select>

                <Button
                  size="sm"
                  variant="secondary"
                  disabled={summary.active === 0}
                  onClick={() => void acknowledgeAllAlerts()}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Acknowledge All
                </Button>
              </>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {tab === 'alerts' ? (
            filteredAlerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4A0A7]/20 py-12 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-400" />
                <p className="mt-2 text-sm font-medium text-[#F5EFF2]">
                  No Alerts Match Current Filters
                </p>
                <p className="mt-1 text-xs text-[#9D93A8]">
                  Try clearing severity/status filters or inject a test event in Fault
                  Simulator.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={cn(
                      'flex flex-col justify-between gap-4 rounded-xl border p-4 transition md:flex-row md:items-center',
                      alert.status === 'resolved'
                        ? 'border-[#D4A0A7]/10 bg-[#10121D]/45 opacity-75'
                        : alert.severity === 'critical'
                        ? 'border-rose-500/35 bg-rose-500/6'
                        : alert.severity === 'warning'
                        ? 'border-amber-500/30 bg-amber-500/5'
                        : 'border-[#D4A0A7]/15 bg-[#10121D]/75'
                    )}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={alert.severity} />
                        <Badge
                          variant={
                            alert.status === 'active'
                              ? 'critical'
                              : alert.status === 'acknowledged'
                              ? 'warning'
                              : 'online'
                          }
                        >
                          {alert.status}
                        </Badge>
                        {alert.isSimulated && (
                          <Badge variant="default">Simulated Fault</Badge>
                        )}
                        {alert.metricValue && (
                          <span className="rounded bg-[#292033] px-2 py-0.5 font-mono text-[11px] text-[#D4A0A7]">
                            {alert.metricValue}
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-semibold text-[#F5EFF2]">
                        {alert.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-[#9D93A8]">
                        {alert.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[11px] text-[#9D93A8]">
                        <button
                          type="button"
                          onClick={() => inspectDeviceInTopology(alert.deviceId)}
                          className="inline-flex items-center gap-1 text-[#D4A0A7] hover:underline cursor-pointer"
                        >
                          {alert.deviceName}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTimeShort(alert.createdAt)} (
                          {formatRelativeTime(alert.createdAt)})
                        </span>
                        {alert.acknowledgedBy && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-300">
                              Ack by {alert.acknowledgedBy}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {alert.status === 'active' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void acknowledgeAlert(alert.id)}
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Acknowledge
                        </Button>
                      )}
                      {alert.status !== 'resolved' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => void resolveAlert(alert.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              {filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => inspectDeviceInTopology(evt.deviceId)}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-3.5 transition hover:border-[#A64D65]/40 hover:bg-[#292033]/50 sm:flex-row sm:items-center cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={evt.severity} />
                      <span className="text-xs font-semibold text-[#F5EFF2]">
                        {evt.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9D93A8]">{evt.details}</p>
                  </div>
                  <div className="shrink-0 text-left font-mono text-[11px] sm:text-right">
                    <p className="text-[#D4A0A7]">{evt.deviceName}</p>
                    <p className="text-[#9D93A8]">
                      {formatTimeShort(evt.timestamp)} •{' '}
                      {formatRelativeTime(evt.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
