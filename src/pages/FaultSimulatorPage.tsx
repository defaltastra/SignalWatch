import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Gauge,
  GitBranch,
  RotateCcw,
  ShieldAlert,
  WifiOff,
  Zap,
} from 'lucide-react'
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
import { cn, formatRelativeTime } from '@/lib/utils'

export function FaultSimulatorPage() {
  const {
    scenario,
    scenarios,
    switchScenario,
    devices,
    topology,
    kpis,
    triggerFault,
    restoreDevice,
    restoreAllFaults,
    inspectDeviceInTopology,
  } = useNetwork()

  const [selectedId, setSelectedId] = useState<string>('')
  const [latencySpikeMs, setLatencySpikeMs] = useState<number>(120)
  const [packetLossPct, setPacketLossPct] = useState<number>(14)
  const [customReason, setCustomReason] = useState<string>('')
  const [busy, setBusy] = useState(false)

  // Keep selectedId valid across scenario switches
  useEffect(() => {
    if (!devices.some((d) => d.id === selectedId)) {
      const preferred =
        devices.find((d) => d.type !== 'cloud') ?? devices[0]
      if (preferred) {
        setSelectedId(preferred.id)
      }
    }
  }, [devices, selectedId])

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? devices[0],
    [devices, selectedId]
  )

  const affectedLinks = useMemo(() => {
    if (!selectedDevice) return []
    return topology.links.filter(
      (l) => l.source === selectedDevice.id || l.target === selectedDevice.id
    )
  }, [topology.links, selectedDevice])

  const faultedDevices = useMemo(
    () => devices.filter((d) => d.activeFault !== null || d.status !== 'online'),
    [devices]
  )

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }

  const scenarioPresets = useMemo(() => {
    switch (scenario.id) {
      case 'tree':
        return [
          {
            label: 'Fail SW1 (Isolate Side 1)',
            icon: WifiOff,
            tone: 'text-rose-400',
            run: async () => {
              setSelectedId('SW1')
              await triggerFault({
                deviceId: 'SW1',
                faultType: 'offline',
                reason: 'Tree Test: SW1 offline — AP1 & SRV1 isolated while SW2 stays online',
              })
            },
          },
          {
            label: 'R1 Latency Breach (100ms)',
            icon: Gauge,
            tone: 'text-amber-400',
            run: async () => {
              setSelectedId('R1')
              await triggerFault({
                deviceId: 'R1',
                faultType: 'high_latency',
                latencyMs: 115,
                reason: 'Tree Test: Gateway R1 latency crossed 100ms alert threshold',
              })
            },
          },
        ]
      case 'star':
        return [
          {
            label: 'Fail Central SW1 (SPOF)',
            icon: WifiOff,
            tone: 'text-rose-400',
            run: async () => {
              setSelectedId('SW1')
              await triggerFault({
                deviceId: 'SW1',
                faultType: 'offline',
                reason: 'Star SPOF Test: Central switch SW1 failed — all 4 endpoints offline',
              })
            },
          },
          {
            label: 'R1 WAN Packet Loss (16%)',
            icon: AlertTriangle,
            tone: 'text-amber-400',
            run: async () => {
              setSelectedId('R1')
              await triggerFault({
                deviceId: 'R1',
                faultType: 'packet_loss',
                packetLossPct: 16,
                reason: 'Star Test: WAN uplink congestion on R1',
              })
            },
          },
        ]
      case 'redundant':
        return [
          {
            label: 'Fail R1 (Trigger R2 Failover)',
            icon: Zap,
            tone: 'text-amber-400',
            run: async () => {
              setSelectedId('R1')
              await triggerFault({
                deviceId: 'R1',
                faultType: 'offline',
                reason: 'Redundant Failover Test: R1 offline — dashed backup link via R2 active',
              })
            },
          },
          {
            label: 'Dual Router Outage (R1 + R2)',
            icon: WifiOff,
            tone: 'text-rose-400',
            run: async () => {
              setSelectedId('R2')
              await triggerFault({
                deviceId: 'R1',
                faultType: 'offline',
                reason: 'Redundant Stress: Primary gateway R1 offline',
              })
              await triggerFault({
                deviceId: 'R2',
                faultType: 'offline',
                reason: 'Redundant Stress: Backup gateway R2 offline',
              })
            },
          },
        ]
      case 'multisite':
      default:
        return [
          {
            label: 'Fail CORE-HQ1 (HQ Backup Failover)',
            icon: Zap,
            tone: 'text-amber-400',
            run: async () => {
              setSelectedId('CORE-HQ1')
              await triggerFault({
                deviceId: 'CORE-HQ1',
                faultType: 'offline',
                reason: 'Multi-Site Failover: CORE-HQ1 down — ACC-HQ fails over to CORE-HQ2',
              })
            },
          },
          {
            label: 'Isolate Branch 1 (FW-B1)',
            icon: WifiOff,
            tone: 'text-rose-400',
            run: async () => {
              setSelectedId('FW-B1')
              await triggerFault({
                deviceId: 'FW-B1',
                faultType: 'offline',
                reason: 'Multi-Site Outage: Branch 1 perimeter firewall FW-B1 offline',
              })
            },
          },
          {
            label: 'HQ Firewall Latency (110ms)',
            icon: Gauge,
            tone: 'text-amber-400',
            run: async () => {
              setSelectedId('FW-HQ')
              await triggerFault({
                deviceId: 'FW-HQ',
                faultType: 'high_latency',
                latencyMs: 110,
                reason: 'Multi-Site DPI Bottleneck: FW-HQ exceeded 80ms alert limit',
              })
            },
          },
        ]
    }
  }, [scenario.id, triggerFault])

  if (!selectedDevice) return null

  return (
    <div className="space-y-6">
      {/* Top Banner + Scenario Switcher + Quick Chaos Scenarios */}
      <Card className="noc-card-elevated">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#713047]/50 text-[#D4A0A7]">
                  <Flame className="h-4 w-4" />
                </span>
                <h2 className="text-base font-semibold text-[#F5EFF2]">
                  Interactive Network Fault Simulator — {scenario.name}
                </h2>
              </div>
              <p className="text-xs text-[#9D93A8]">
                {scenario.description} Cascade isolation and dashed backup link failovers update live across topology, KPIs, alerts, and events.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void switchScenario(s.id)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                    scenario.id === s.id
                      ? 'border-[#D4A0A7]/45 bg-[#713047]/60 text-[#F5EFF2]'
                      : 'border-[#D4A0A7]/14 bg-[#10121D]/75 text-[#9D93A8] hover:text-[#F5EFF2]'
                  )}
                >
                  {s.shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#D4A0A7]/12 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9D93A8]">
              Scenario Tests:
            </span>
            {scenarioPresets.map((preset) => {
              const Icon = preset.icon
              return (
                <Button
                  key={preset.label}
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void runAction(preset.run)}
                >
                  <Icon className={cn('h-3.5 w-3.5', preset.tone)} />
                  {preset.label}
                </Button>
              )
            })}
            <Button
              size="sm"
              variant="success"
              disabled={busy || faultedDevices.length === 0}
              onClick={() => void runAction(restoreAllFaults)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore All ({faultedDevices.length})
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Target Device Selector */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>1. Select Target Network Device</CardTitle>
            <CardDescription>
              {devices.length} components from {scenario.shortName}
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[490px] space-y-2 overflow-y-auto pr-2">
            {devices.map((device) => {
              const isSelected = device.id === selectedDevice.id
              return (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => setSelectedId(device.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition cursor-pointer',
                    isSelected
                      ? 'border-[#D4A0A7]/50 bg-gradient-to-r from-[#713047]/45 to-[#292033]/85 shadow-lg'
                      : 'border-[#D4A0A7]/12 bg-[#10121D]/70 hover:border-[#A64D65]/40 hover:bg-[#292033]/50'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4A0A7]/18 bg-[#1B1C2B] text-[#D4A0A7]">
                      <DeviceIcon type={device.type} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F5EFF2]">
                        {device.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-[#9D93A8]">
                        {device.ipAddress} • {device.role || getDeviceTypeLabel(device.type)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusPill status={device.status} />
                    <span className="font-mono text-[10px] text-[#9D93A8]">
                      {device.status === 'offline'
                        ? device.downstreamAffectedBy
                          ? 'Isolated'
                          : 'Unreachable'
                        : `${device.latencyMs}ms / alert ${device.alertLatencyMs}ms`}
                    </span>
                  </div>
                </button>
              )
            })}
          </CardContent>
        </Card>

        {/* Right: Fault Controls & Live Impact */}
        <div className="space-y-5 lg:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#D4A0A7]" />
                  2. Configure &amp; Inject Fault — {selectedDevice.name}
                </CardTitle>
                <CardDescription>
                  {selectedDevice.role} • {selectedDevice.location} • Normal{' '}
                  {selectedDevice.normalLatencyMs}ms / Alert{' '}
                  {selectedDevice.alertLatencyMs}ms • {affectedLinks.length} link(s)
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => inspectDeviceInTopology(selectedDevice.id)}
              >
                <GitBranch className="h-3.5 w-3.5" />
                View in Topology
              </Button>
            </CardHeader>

            <CardContent className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D4A0A7]">
                  Simulation Note / Root Cause (Optional)
                </label>
                <Input
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="e.g., Simulated link cut or gateway congestion test"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#D4A0A7]/15 bg-[#10121D]/75 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5EFF2]">
                      High Latency Target
                    </span>
                    <span className="font-mono font-semibold text-amber-300">
                      {latencySpikeMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={450}
                    step={5}
                    value={latencySpikeMs}
                    onChange={(e) => setLatencySpikeMs(Number(e.target.value))}
                    className="mt-3 w-full accent-[#A64D65] cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-[#9D93A8]">
                    <span>50 ms</span>
                    <span>Alert: {selectedDevice.alertLatencyMs} ms</span>
                    <span>450 ms</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D4A0A7]/15 bg-[#10121D]/75 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5EFF2]">
                      Packet Loss Target
                    </span>
                    <span className="font-mono font-semibold text-amber-300">
                      {packetLossPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    step={1}
                    value={packetLossPct}
                    onChange={(e) => setPacketLossPct(Number(e.target.value))}
                    className="mt-3 w-full accent-[#A64D65] cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-[#9D93A8]">
                    <span>2%</span>
                    <span>40%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() =>
                    void runAction(() =>
                      triggerFault({
                        deviceId: selectedDevice.id,
                        faultType: 'offline',
                        reason: customReason || undefined,
                      })
                    )
                  }
                >
                  <WifiOff className="h-4 w-4" />
                  Trigger Offline
                </Button>

                <Button
                  variant="warning"
                  disabled={busy}
                  onClick={() =>
                    void runAction(() =>
                      triggerFault({
                        deviceId: selectedDevice.id,
                        faultType: 'high_latency',
                        latencyMs: latencySpikeMs,
                        reason: customReason || undefined,
                      })
                    )
                  }
                >
                  <Gauge className="h-4 w-4" />
                  Inject Latency
                </Button>

                <Button
                  variant="warning"
                  disabled={busy}
                  onClick={() =>
                    void runAction(() =>
                      triggerFault({
                        deviceId: selectedDevice.id,
                        faultType: 'packet_loss',
                        packetLossPct,
                        reason: customReason || undefined,
                      })
                    )
                  }
                >
                  <AlertTriangle className="h-4 w-4" />
                  Inject Packet Loss
                </Button>

                <Button
                  variant="success"
                  disabled={busy || selectedDevice.status === 'online'}
                  onClick={() =>
                    void runAction(() => restoreDevice(selectedDevice.id))
                  }
                >
                  <RotateCcw className="h-4 w-4" />
                  Restore Device
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#D4A0A7]" />
                  Global KPI Impact
                </CardTitle>
                <CardDescription>Live telemetry posture after simulations</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-3">
                  <span className="text-[10px] uppercase text-[#9D93A8]">
                    Health Score
                  </span>
                  <p className="mt-1 font-mono text-lg font-bold text-[#F5EFF2]">
                    {kpis?.healthScore ?? 0}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-3">
                  <span className="text-[10px] uppercase text-[#9D93A8]">
                    Availability
                  </span>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-300">
                    {kpis?.availabilityPct ?? 0}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-3">
                  <span className="text-[10px] uppercase text-[#9D93A8]">
                    Mean Latency
                  </span>
                  <p className="mt-1 font-mono text-lg font-bold text-[#D4A0A7]">
                    {kpis?.avgLatencyMs ?? 0} ms
                  </p>
                </div>
                <div className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-3">
                  <span className="text-[10px] uppercase text-[#9D93A8]">
                    Active Alerts
                  </span>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-300">
                    {kpis?.activeAlerts ?? 0}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Faults &amp; Isolated Nodes</CardTitle>
                <CardDescription>
                  Direct faults and downstream cascade impacts
                </CardDescription>
              </CardHeader>
              <CardContent>
                {faultedDevices.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/25 bg-emerald-500/5 py-7 text-center">
                    <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                    <p className="mt-2 text-xs font-medium text-[#F5EFF2]">
                      Zero Active Faults
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9D93A8]">
                      All {devices.length} nodes are operating within baseline SLA.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                    {faultedDevices.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#D4A0A7]/15 bg-[#10121D]/80 p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-semibold text-[#F5EFF2]">
                              {d.name}
                            </span>
                            <StatusPill status={d.status} />
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#9D93A8]">
                            {d.activeFault
                              ? `${d.activeFault.reason} (${formatRelativeTime(
                                  d.activeFault.injectedAt
                                )})`
                              : d.downstreamAffectedBy
                              ? `Isolated downstream of ${d.downstreamAffectedBy}`
                              : 'Link degradation warning'}
                          </p>
                        </div>
                        {d.activeFault && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => void runAction(() => restoreDevice(d.id))}
                          >
                            Restore
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
