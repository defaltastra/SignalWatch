import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Gauge,
  RadioTower,
  RefreshCw,
  Server,
  ShieldAlert,
  TrendingUp,
  WifiOff,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '@/components/common/AnimatedNumber'
import { SeverityBadge } from '@/components/common/StatusPill'
import { NetworkHealthCard } from '@/components/overview/NetworkHealthCard'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useNetwork } from '@/context/NetworkContext'
import { cn, formatRelativeTime, formatTimeShort } from '@/lib/utils'
import type { EventCategory } from '@/types/network'

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#1B1C2B',
  border: '1px solid rgba(212, 160, 167, 0.25)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#F5EFF2',
  boxShadow: '0 14px 30px rgba(0, 0, 0, 0.55)',
}

function EventCategoryIcon({ category }: { category: EventCategory }) {
  switch (category) {
    case 'disconnection':
      return <WifiOff className="h-3.5 w-3.5 text-rose-400" />
    case 'latency_spike':
      return <Gauge className="h-3.5 w-3.5 text-amber-400" />
    case 'packet_loss':
      return <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
    case 'recovery':
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
    case 'failover':
      return <Activity className="h-3.5 w-3.5 text-emerald-300" />
    case 'fault_simulation':
      return <ShieldAlert className="h-3.5 w-3.5 text-[#D4A0A7]" />
    default:
      return <Activity className="h-3.5 w-3.5 text-[#D4A0A7]" />
  }
}

export function OverviewPage() {
  const {
    kpis,
    telemetryHistory,
    events,
    setActivePage,
    inspectDeviceInTopology,
  } = useNetwork()

  if (!kpis) return null

  const kpiCards = [
    {
      label: 'Total Devices',
      value: kpis.totalDevices,
      decimals: 0,
      suffix: '',
      icon: Server,
      trend: '4 Tiers Active',
      trendPositive: true,
      accent: 'from-[#713047]/40 to-[#292033]/60 border-[#D4A0A7]/20',
      iconBg: 'bg-[#713047]/45 text-[#D4A0A7]',
      statusText: 'Managed Inventory',
    },
    {
      label: 'Online Devices',
      value: kpis.onlineDevices,
      decimals: 0,
      suffix: `/${kpis.totalDevices}`,
      icon: RadioTower,
      trend:
        kpis.offlineDevices > 0
          ? `${kpis.offlineDevices} offline`
          : `${kpis.warningDevices} warning`,
      trendPositive: kpis.offlineDevices === 0,
      accent:
        kpis.offlineDevices > 0
          ? 'from-rose-500/15 to-[#1B1C2B] border-rose-500/30'
          : 'from-emerald-500/12 to-[#1B1C2B] border-emerald-500/25',
      iconBg:
        kpis.offlineDevices > 0
          ? 'bg-rose-500/18 text-rose-300'
          : 'bg-emerald-500/18 text-emerald-300',
      statusText: kpis.offlineDevices > 0 ? 'Degraded Fleet' : 'Fleet Connected',
    },
    {
      label: 'Active Alerts',
      value: kpis.activeAlerts,
      decimals: 0,
      suffix: '',
      icon: BellRing,
      trend:
        kpis.trends.alertsDelta > 0
          ? `+${kpis.trends.alertsDelta} new`
          : kpis.activeAlerts === 0
          ? 'Queue Clear'
          : 'Requires Triage',
      trendPositive: kpis.activeAlerts === 0,
      accent:
        kpis.activeAlerts > 2
          ? 'from-rose-500/15 to-[#1B1C2B] border-rose-500/30'
          : kpis.activeAlerts > 0
          ? 'from-amber-500/12 to-[#1B1C2B] border-amber-500/25'
          : 'from-[#713047]/25 to-[#1B1C2B] border-[#D4A0A7]/18',
      iconBg:
        kpis.activeAlerts > 2
          ? 'bg-rose-500/18 text-rose-300'
          : kpis.activeAlerts > 0
          ? 'bg-amber-500/18 text-amber-300'
          : 'bg-[#713047]/40 text-[#D4A0A7]',
      statusText: 'Incident Monitor',
    },
    {
      label: 'Average Latency',
      value: kpis.avgLatencyMs,
      decimals: 1,
      suffix: ' ms',
      icon: Gauge,
      trend: `${kpis.trends.latencyDeltaMs > 0 ? '+' : ''}${kpis.trends.latencyDeltaMs} ms`,
      trendPositive: kpis.avgLatencyMs <= 35,
      accent:
        kpis.avgLatencyMs > 55
          ? 'from-amber-500/15 to-[#1B1C2B] border-amber-500/30'
          : 'from-[#713047]/25 to-[#1B1C2B] border-[#D4A0A7]/18',
      iconBg:
        kpis.avgLatencyMs > 55
          ? 'bg-amber-500/18 text-amber-300'
          : 'bg-[#713047]/45 text-[#D4A0A7]',
      statusText: kpis.avgLatencyMs > 55 ? 'Elevated RTT' : 'Optimal RTT',
    },
    {
      label: 'Network Availability',
      value: kpis.availabilityPct,
      decimals: 2,
      suffix: '%',
      icon: TrendingUp,
      trend: `${kpis.trends.availabilityDeltaPct >= 0 ? '+' : ''}${kpis.trends.availabilityDeltaPct}%`,
      trendPositive: kpis.availabilityPct >= 95,
      accent:
        kpis.availabilityPct < 90
          ? 'from-rose-500/15 to-[#1B1C2B] border-rose-500/30'
          : 'from-[#713047]/30 to-[#1B1C2B] border-[#D4A0A7]/20',
      iconBg: 'bg-[#A64D65]/25 text-[#D4A0A7]',
      statusText: 'SLA Target 99.5%',
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpiCards.map((card, index) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              whileHover={{ y: -2 }}
              className={cn(
                'relative overflow-hidden rounded-xl border bg-gradient-to-br p-4 shadow-lg transition-all',
                card.accent
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#9D93A8]">{card.label}</p>
                  <div className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#F5EFF2] sm:text-[26px]">
                    <AnimatedNumber
                      value={card.value}
                      decimals={card.decimals}
                      suffix={card.suffix}
                    />
                  </div>
                </div>
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4A0A7]/15',
                    card.iconBg
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#D4A0A7]/10 pt-2.5 text-[11px]">
                <span className="text-[#9D93A8]">{card.statusText}</span>
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-mono font-medium',
                    card.trendPositive ? 'text-emerald-300' : 'text-amber-300'
                  )}
                >
                  {card.trendPositive ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {card.trend}
                </span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Health Visualization + Primary Latency & Bandwidth Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <NetworkHealthCard kpis={kpis} />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:col-span-8">
          {/* Network Latency Over Time */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Network Latency Over Time</CardTitle>
                <CardDescription>
                  Mean core-to-edge round-trip delay (ms)
                </CardDescription>
              </div>
              <span className="rounded-lg border border-[#D4A0A7]/18 bg-[#10121D] px-2.5 py-1 font-mono text-xs text-[#D4A0A7]">
                {kpis.avgLatencyMs} ms avg
              </span>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={telemetryHistory}>
                  <defs>
                    <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A64D65" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#713047" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(212,160,167,0.08)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="timeLabel"
                    tick={{ fill: '#9D93A8', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fill: '#9D93A8', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                    unit="ms"
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="avgLatencyMs"
                    name="Latency (ms)"
                    stroke="#D4A0A7"
                    strokeWidth={2.2}
                    fill="url(#latencyGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Bandwidth Utilization & Packet Loss */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Bandwidth Utilization</CardTitle>
                  <CardDescription>Aggregate mesh throughput (Mbps)</CardDescription>
                </div>
                <span className="font-mono text-xs text-emerald-300">
                  {kpis.totalThroughputGbps} Gbps
                </span>
              </CardHeader>
              <CardContent className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetryHistory}>
                    <defs>
                      <linearGradient id="bwGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D4A0A7" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#292033" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(212,160,167,0.07)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="timeLabel"
                      tick={{ fill: '#9D93A8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{ fill: '#9D93A8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                    />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Area
                      type="monotone"
                      dataKey="bandwidthMbps"
                      name="Throughput (Mbps)"
                      stroke="#A64D65"
                      strokeWidth={2}
                      fill="url(#bwGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Packet Loss &amp; Availability</CardTitle>
                  <CardDescription>Frame drop % across active hops</CardDescription>
                </div>
                <span
                  className={cn(
                    'font-mono text-xs',
                    kpis.packetLossPct > 1 ? 'text-rose-300' : 'text-[#D4A0A7]'
                  )}
                >
                  {kpis.packetLossPct}% loss
                </span>
              </CardHeader>
              <CardContent className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetryHistory}>
                    <defs>
                      <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(212,160,167,0.07)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="timeLabel"
                      tick={{ fill: '#9D93A8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{ fill: '#9D93A8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={36}
                      unit="%"
                    />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Area
                      type="monotone"
                      dataKey="packetLossPct"
                      name="Packet Loss (%)"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      fill="url(#lossGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Device Availability Chart + Recent Events Timeline */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Device Availability Trend</CardTitle>
              <CardDescription>Rolling SLA reachability percentage</CardDescription>
            </div>
            <span className="font-mono text-xs text-emerald-300">
              {kpis.availabilityPct}%
            </span>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={telemetryHistory}>
                <defs>
                  <linearGradient id="availGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34D399" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(212,160,167,0.07)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={26}
                />
                <YAxis
                  domain={[70, 100]}
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  unit="%"
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="availabilityPct"
                  name="Availability (%)"
                  stroke="#34D399"
                  strokeWidth={2}
                  fill="url(#availGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-[#D4A0A7]" />
                Recent Network Events
              </CardTitle>
              <CardDescription>
                Disconnections, latency warnings, recoveries &amp; simulated faults
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActivePage('simulator')}
              >
                Simulate Fault
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActivePage('alerts')}
              >
                All Events
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {events.slice(0, 7).map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => inspectDeviceInTopology(evt.deviceId)}
                  className="group flex items-start gap-3 rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/70 p-3 transition hover:border-[#A64D65]/40 hover:bg-[#292033]/55 cursor-pointer"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#D4A0A7]/15 bg-[#1B1C2B]">
                    <EventCategoryIcon category={evt.category} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#F5EFF2] group-hover:text-[#D4A0A7]">
                        {evt.title}
                      </p>
                      <SeverityBadge severity={evt.severity} />
                    </div>
                    <p className="mt-1 text-xs text-[#9D93A8]">{evt.details}</p>
                    <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-[#9D93A8]/85">
                      <span className="text-[#D4A0A7]">{evt.deviceName}</span>
                      <span>•</span>
                      <span>{formatTimeShort(evt.timestamp)}</span>
                      <span>({formatRelativeTime(evt.timestamp)})</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
