import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  Cpu,
  Gauge,
  MapPin,
  RotateCcw,
  ShieldAlert,
  WifiOff,
  X,
} from 'lucide-react'
import { DeviceIcon, getDeviceTypeLabel } from '@/components/common/DeviceIcon'
import { SeverityBadge, StatusPill } from '@/components/common/StatusPill'
import { Button } from '@/components/ui/button'
import { useNetwork } from '@/context/NetworkContext'
import { cn, formatUptime } from '@/lib/utils'
import type { NetworkDevice, NetworkLink } from '@/types/network'

export function NodeInspectorPanel({
  device,
  links,
  onClose,
}: {
  device: NetworkDevice
  links: NetworkLink[]
  onClose: () => void
}) {
  const { alerts, triggerFault, restoreDevice, devices } = useNetwork()

  const deviceAlerts = alerts.filter(
    (a) => a.deviceId === device.id && a.status !== 'resolved'
  )

  const connectedLinks = links.filter(
    (l) => l.source === device.id || l.target === device.id
  )

  const deviceNameById = new Map(devices.map((d) => [d.id, d.name]))

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      className="noc-card-elevated flex h-full w-full flex-col overflow-hidden rounded-2xl xl:w-[370px]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#D4A0A7]/14 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4A0A7]/25 bg-[#713047]/40 text-[#D4A0A7]">
            <DeviceIcon type={device.type} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#F5EFF2]">
              {device.name}
            </h3>
            <p className="truncate font-mono text-[11px] text-[#9D93A8]">
              {device.ipAddress} • {device.role || getDeviceTypeLabel(device.type)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#9D93A8] hover:bg-[#292033] hover:text-[#F5EFF2] cursor-pointer"
          aria-label="Close inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <StatusPill status={device.status} size="md" />
          <span className="inline-flex items-center gap-1 text-xs text-[#9D93A8]">
            <MapPin className="h-3.5 w-3.5 text-[#A64D65]" />
            {device.location}
          </span>
        </div>

        {device.downstreamAffectedBy && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            Downstream isolation: unreachable because <strong className="text-white">{device.downstreamAffectedBy}</strong> is offline.
          </div>
        )}

        {/* Telemetry Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {[
            {
              label: 'RTT Latency',
              value: device.status === 'offline' ? 'Timeout' : `${device.latencyMs} ms`,
              warn: device.latencyMs > 55 || device.status === 'offline',
            },
            {
              label: 'Packet Loss',
              value: `${device.packetLossPct}%`,
              warn: device.packetLossPct >= 1,
            },
            {
              label: 'Link Utilization',
              value:
                device.status === 'offline'
                  ? '0%'
                  : `${device.bandwidthUtilizationPct}%`,
              warn: device.bandwidthUtilizationPct > 85,
            },
            {
              label: 'Signal Quality',
              value:
                device.status === 'offline' ? '0%' : `${device.signalQualityPct}%`,
              warn: device.signalQualityPct < 80,
            },
            {
              label: 'SNR / Jitter',
              value:
                device.status === 'offline'
                  ? '—'
                  : `${device.snrDb} dB / ${device.jitterMs} ms`,
              warn: false,
            },
            {
              label: 'CPU / Memory',
              value:
                device.status === 'offline'
                  ? '—'
                  : `${device.cpuPct}% / ${device.memoryPct}%`,
              warn: device.cpuPct > 85,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/75 p-2.5"
            >
              <span className="block text-[10px] uppercase tracking-wider text-[#9D93A8]">
                {stat.label}
              </span>
              <span
                className={cn(
                  'mt-1 block font-mono text-xs font-semibold',
                  stat.warn ? 'text-amber-300' : 'text-[#F5EFF2]'
                )}
              >
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        {/* Hardware Metadata */}
        <div className="space-y-2 rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/65 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#D4A0A7]">
            <Cpu className="h-3.5 w-3.5" />
            Hardware &amp; OS Profile
          </div>
          <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
            <span className="text-[#9D93A8]">Vendor / Model</span>
            <span className="text-right text-[#F5EFF2]">
              {device.vendor} {device.model}
            </span>
            <span className="text-[#9D93A8]">Firmware</span>
            <span className="text-right font-mono text-[#F5EFF2]">
              {device.firmware}
            </span>
            <span className="text-[#9D93A8]">Region</span>
            <span className="text-right text-[#F5EFF2]">{device.region}</span>
            <span className="text-[#9D93A8]">Normal / Alert RTT</span>
            <span className="text-right font-mono text-[#D4A0A7]">
              {device.normalLatencyMs}ms / {device.alertLatencyMs}ms
            </span>
            <span className="text-[#9D93A8]">Uptime</span>
            <span className="text-right font-mono text-emerald-300">
              {device.status === 'offline' ? 'Offline' : formatUptime(device.uptimeSeconds)}
            </span>
          </div>
        </div>

        {/* Connected Links */}
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F5EFF2]">
            <Activity className="h-3.5 w-3.5 text-[#D4A0A7]" />
            Connected Interfaces ({connectedLinks.length})
          </p>
          <div className="space-y-1.5">
            {connectedLinks.map((lnk) => {
              const peerId = lnk.source === device.id ? lnk.target : lnk.source
              const peerName = deviceNameById.get(peerId) ?? peerId
              return (
                <div
                  key={lnk.id}
                  className="flex items-center justify-between rounded-lg border border-[#D4A0A7]/12 bg-[#10121D]/70 px-3 py-2 text-[11px]"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-medium text-[#F5EFF2]">{peerName}</p>
                      {lnk.failoverActive ? (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 font-mono text-[9px] font-semibold text-emerald-300">
                          FAILOVER
                        </span>
                      ) : lnk.isBackup ? (
                        <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono text-[9px] text-[#9D93A8]">
                          BACKUP
                        </span>
                      ) : null}
                    </div>
                    <p className="font-mono text-[10px] text-[#9D93A8]">
                      {lnk.cable} ({lnk.sourceInterface} ↔ {lnk.targetInterface})
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusPill status={lnk.status} />
                    <p className="mt-1 font-mono text-[10px] text-[#9D93A8]">
                      {lnk.status === 'down'
                        ? 'No carrier'
                        : `${lnk.latencyMs} ms • ${lnk.bandwidthGbps}G`}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Active Alerts */}
        {deviceAlerts.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Active Incidents ({deviceAlerts.length})
            </p>
            {deviceAlerts.map((alt) => (
              <div
                key={alt.id}
                className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#F5EFF2]">{alt.title}</span>
                  <SeverityBadge severity={alt.severity} />
                </div>
                <p className="mt-1 text-[11px] text-[#9D93A8]">{alt.description}</p>
              </div>
            ))}
          </div>
        )}

        {/* Quick Fault Simulator Actions */}
        <div className="space-y-2 rounded-xl border border-[#A64D65]/30 bg-[#713047]/15 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#D4A0A7]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Quick Fault Injection
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={() =>
                void triggerFault({ deviceId: device.id, faultType: 'offline' })
              }
            >
              <WifiOff className="h-3.5 w-3.5" />
              Go Offline
            </Button>
            <Button
              size="sm"
              variant="warning"
              onClick={() =>
                void triggerFault({
                  deviceId: device.id,
                  faultType: 'high_latency',
                  latencyMs: Math.max(device.alertLatencyMs, 100),
                })
              }
            >
              <Gauge className="h-3.5 w-3.5" />
              +{Math.max(device.alertLatencyMs, 100)}ms Lag
            </Button>
            <Button
              size="sm"
              variant="warning"
              onClick={() =>
                void triggerFault({
                  deviceId: device.id,
                  faultType: 'packet_loss',
                  packetLossPct: 14,
                })
              }
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              14% Loss
            </Button>
            <Button
              size="sm"
              variant="success"
              onClick={() => void restoreDevice(device.id)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </Button>
          </div>
        </div>
      </div>
    </motion.aside>
  )
}
