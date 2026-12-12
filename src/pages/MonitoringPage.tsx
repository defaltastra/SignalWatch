import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowUpDown,
  ExternalLink,
  Gauge,
  Radio,
  Search,
  Signal,
  Wifi,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DeviceIcon, getDeviceTypeLabel } from '@/components/common/DeviceIcon'
import { StatusPill } from '@/components/common/StatusPill'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useNetwork } from '@/context/NetworkContext'
import { cn, formatUptime } from '@/lib/utils'
import type { DeviceStatus, DeviceType } from '@/types/network'

const TOOLTIP_STYLE = {
  backgroundColor: '#1B1C2B',
  border: '1px solid rgba(212, 160, 167, 0.25)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#F5EFF2',
}

type SortKey = 'name' | 'latencyMs' | 'packetLossPct' | 'bandwidthUtilizationPct' | 'signalQualityPct'

export function MonitoringPage() {
  const { devices, telemetryHistory, inspectDeviceInTopology } = useNetwork()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | DeviceType>('all')
  const [sortBy, setSortBy] = useState<SortKey>('name')
  const [sortAsc, setSortAsc] = useState(true)

  const signalSummary = useMemo(() => {
    const active = devices.filter((d) => d.status !== 'offline')
    if (active.length === 0) {
      return { avgSignal: 0, avgSnr: 0, avgJitter: 0, peakUtil: 0 }
    }
    const avgSignal = Number(
      (active.reduce((s, d) => s + d.signalQualityPct, 0) / active.length).toFixed(1)
    )
    const avgSnr = Number(
      (active.reduce((s, d) => s + d.snrDb, 0) / active.length).toFixed(1)
    )
    const avgJitter = Number(
      (active.reduce((s, d) => s + d.jitterMs, 0) / active.length).toFixed(2)
    )
    const peakUtil = Number(
      Math.max(...active.map((d) => d.bandwidthUtilizationPct)).toFixed(1)
    )
    return { avgSignal, avgSnr, avgJitter, peakUtil }
  }, [devices])

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return devices
      .filter((d) => {
        if (statusFilter !== 'all' && d.status !== statusFilter) return false
        if (typeFilter !== 'all' && d.type !== typeFilter) return false
        if (!q) return true
        return (
          d.name.toLowerCase().includes(q) ||
          d.ipAddress.toLowerCase().includes(q) ||
          d.location.toLowerCase().includes(q) ||
          d.vendor.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1
        if (sortBy === 'name') return a.name.localeCompare(b.name) * dir
        return (a[sortBy] - b[sortBy]) * dir
      })
  }, [devices, search, statusFilter, typeFilter, sortBy, sortAsc])

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc((v) => !v)
    } else {
      setSortBy(key)
      setSortAsc(key === 'name')
    }
  }

  return (
    <div className="space-y-6">
      {/* Signal Quality Metric Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Mean Signal Quality',
            value: `${signalSummary.avgSignal}%`,
            sub: 'Optical & RF composite',
            icon: Signal,
            tone: signalSummary.avgSignal >= 90 ? 'text-emerald-300' : 'text-amber-300',
          },
          {
            label: 'Carrier SNR Margin',
            value: `${signalSummary.avgSnr} dB`,
            sub: 'Target > 24.0 dB',
            icon: Radio,
            tone: 'text-[#D4A0A7]',
          },
          {
            label: 'Mean Packet Jitter',
            value: `${signalSummary.avgJitter} ms`,
            sub: 'RFC 3393 inter-arrival',
            icon: Activity,
            tone: signalSummary.avgJitter > 8 ? 'text-amber-300' : 'text-[#F5EFF2]',
          },
          {
            label: 'Peak Link Saturation',
            value: `${signalSummary.peakUtil}%`,
            sub: 'Highest active interface',
            icon: Wifi,
            tone: signalSummary.peakUtil > 80 ? 'text-amber-300' : 'text-emerald-300',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#9D93A8]">{item.label}</p>
                  <p className={cn('mt-1.5 font-mono text-2xl font-bold', item.tone)}>
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] text-[#9D93A8]">{item.sub}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A0A7]/18 bg-[#713047]/35 text-[#D4A0A7]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* 4 Telemetry Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Live Latency Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-[#D4A0A7]" />
                Live Latency Telemetry
              </CardTitle>
              <CardDescription>End-to-end RTT progression (ms)</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={telemetryHistory}>
                <defs>
                  <linearGradient id="monLat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4A0A7" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#713047" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(212,160,167,0.08)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={26}
                />
                <YAxis
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  unit="ms"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="avgLatencyMs"
                  name="Avg Latency (ms)"
                  stroke="#D4A0A7"
                  strokeWidth={2}
                  fill="url(#monLat)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Bandwidth Usage Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Bandwidth Usage</CardTitle>
            <CardDescription>Real-time aggregated throughput (Mbps)</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={telemetryHistory.slice(-16)}>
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
                  width={44}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="bandwidthMbps"
                  name="Throughput (Mbps)"
                  fill="#A64D65"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Packet Loss Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Packet Loss Monitor</CardTitle>
            <CardDescription>Frame drop ratio across active interfaces (%)</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetryHistory}>
                <CartesianGrid stroke="rgba(212,160,167,0.08)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={26}
                />
                <YAxis
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  unit="%"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="packetLossPct"
                  name="Packet Loss (%)"
                  stroke="#F59E0B"
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Signal Quality & Jitter Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Signal Quality &amp; Jitter</CardTitle>
            <CardDescription>Signal integrity (%) vs jitter variance (ms)</CardDescription>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetryHistory}>
                <CartesianGrid stroke="rgba(212,160,167,0.08)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={26}
                />
                <YAxis
                  yAxisId="left"
                  domain={[50, 100]}
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                  unit="%"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#9D93A8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                  unit="ms"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="signalQualityPct"
                  name="Signal Quality (%)"
                  stroke="#34D399"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="jitterMs"
                  name="Jitter (ms)"
                  stroke="#D4A0A7"
                  strokeWidth={1.8}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Device Inventory Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Managed Device Inventory</CardTitle>
            <CardDescription>
              Showing {filteredDevices.length} of {devices.length} telecom network elements
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#9D93A8]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search device, IP, site..."
                className="pl-9"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | DeviceStatus)}
              className="h-9 rounded-lg border border-[#D4A0A7]/18 bg-[#10121D] px-3 text-xs text-[#F5EFF2] focus:border-[#A64D65] focus:outline-none"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="online">Online</option>
              <option value="warning">Warning</option>
              <option value="offline">Offline</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | DeviceType)}
              className="h-9 rounded-lg border border-[#D4A0A7]/18 bg-[#10121D] px-3 text-xs text-[#F5EFF2] focus:border-[#A64D65] focus:outline-none"
              aria-label="Filter by device type"
            >
              <option value="all">All Device Types</option>
              <option value="cloud">WAN Cloud</option>
              <option value="router">Routers</option>
              <option value="firewall">Firewalls</option>
              <option value="switch">Switches</option>
              <option value="access_point">Access Points</option>
              <option value="server">Servers</option>
              <option value="pc">Workstations</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {filteredDevices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4A0A7]/20 py-12 text-center">
              <p className="text-sm font-medium text-[#F5EFF2]">
                No matching network devices found
              </p>
              <p className="mt-1 text-xs text-[#9D93A8]">
                Adjust your search query or clear active status/type filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('all')
                  setTypeFilter('all')
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4A0A7]/12 text-[11px] uppercase tracking-wider text-[#9D93A8]">
                    <th className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[#F5EFF2] cursor-pointer"
                      >
                        Device <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">IP &amp; Site</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('latencyMs')}
                        className="inline-flex items-center gap-1 hover:text-[#F5EFF2] cursor-pointer"
                      >
                        Latency <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('packetLossPct')}
                        className="inline-flex items-center gap-1 hover:text-[#F5EFF2] cursor-pointer"
                      >
                        Loss <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('bandwidthUtilizationPct')}
                        className="inline-flex items-center gap-1 hover:text-[#F5EFF2] cursor-pointer"
                      >
                        Utilization <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('signalQualityPct')}
                        className="inline-flex items-center gap-1 hover:text-[#F5EFF2] cursor-pointer"
                      >
                        Signal <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">Uptime</th>
                    <th className="py-3 pl-3 text-right">Topology</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4A0A7]/8">
                  {filteredDevices.map((device) => (
                    <tr
                      key={device.id}
                      className="group transition hover:bg-[#292033]/40"
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4A0A7]/15 bg-[#10121D] text-[#D4A0A7]">
                            <DeviceIcon type={device.type} className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#F5EFF2]">
                              {device.name}
                            </p>
                            <p className="text-[11px] text-[#9D93A8]">
                              {getDeviceTypeLabel(device.type)} • {device.vendor}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-mono text-[#D4A0A7]">{device.ipAddress}</p>
                        <p className="text-[11px] text-[#9D93A8]">{device.location}</p>
                      </td>
                      <td className="py-3 px-3">
                        <StatusPill status={device.status} />
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <span
                          className={cn(
                            device.status === 'offline'
                              ? 'text-rose-300'
                              : device.latencyMs > 55
                              ? 'text-amber-300'
                              : 'text-[#F5EFF2]'
                          )}
                        >
                          {device.status === 'offline' ? 'Timeout' : `${device.latencyMs} ms`}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <span
                          className={cn(
                            device.packetLossPct >= 1 ? 'text-rose-300' : 'text-[#F5EFF2]'
                          )}
                        >
                          {device.packetLossPct}%
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="w-28 space-y-1">
                          <div className="flex justify-between font-mono text-[10px]">
                            <span>
                              {device.status === 'offline'
                                ? '0%'
                                : `${device.bandwidthUtilizationPct}%`}
                            </span>
                            <span className="text-[#9D93A8]">{device.bandwidthGbps}G</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#10121D]">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all duration-300',
                                device.bandwidthUtilizationPct > 80
                                  ? 'bg-amber-400'
                                  : 'bg-[#A64D65]'
                              )}
                              style={{
                                width: `${
                                  device.status === 'offline'
                                    ? 0
                                    : device.bandwidthUtilizationPct
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        {device.status === 'offline'
                          ? '—'
                          : `${device.signalQualityPct}%`}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#9D93A8]">
                        {device.status === 'offline'
                          ? 'Offline'
                          : formatUptime(device.uptimeSeconds)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => inspectDeviceInTopology(device.id)}
                        >
                          Inspect
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
