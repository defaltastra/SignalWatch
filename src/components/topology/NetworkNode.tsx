import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { AlertTriangle, WifiOff } from 'lucide-react'
import { DeviceIcon, getDeviceTypeLabel } from '@/components/common/DeviceIcon'
import { cn } from '@/lib/utils'
import type { NetworkDevice } from '@/types/network'

export type NetworkNodeData = {
  device: NetworkDevice
  tier: 'wan' | 'core' | 'distribution' | 'access' | 'edge'
  isSelected: boolean
  dimmed: boolean
}

export type NetworkFlowNode = Node<NetworkNodeData, 'networkDevice'>

export const NetworkNode = memo(function NetworkNode({
  data,
}: NodeProps<NetworkFlowNode>) {
  const { device, isSelected, dimmed } = data

  const statusStyles = {
    online: {
      border: isSelected
        ? 'border-[#D4A0A7] ring-2 ring-[#D4A0A7]/35'
        : 'border-[#D4A0A7]/25 hover:border-[#A64D65]/70',
      glow: 'shadow-[0_10px_28px_-10px_rgba(52,211,153,0.28)]',
      dot: 'bg-emerald-400',
      ping: 'bg-emerald-400',
      iconBg: 'bg-[#713047]/45 text-[#D4A0A7]',
    },
    warning: {
      border: isSelected
        ? 'border-amber-400 ring-2 ring-amber-400/35'
        : 'border-amber-500/45 hover:border-amber-400',
      glow: 'shadow-[0_10px_30px_-8px_rgba(245,158,11,0.38)]',
      dot: 'bg-amber-400',
      ping: 'bg-amber-400',
      iconBg: 'bg-amber-500/18 text-amber-300',
    },
    offline: {
      border: isSelected
        ? 'border-rose-400 ring-2 ring-rose-500/40'
        : 'border-rose-500/50 hover:border-rose-400',
      glow: 'shadow-[0_10px_32px_-8px_rgba(244,63,94,0.42)]',
      dot: 'bg-rose-500',
      ping: 'bg-rose-500',
      iconBg: 'bg-rose-500/20 text-rose-300',
    },
  }[device.status]

  return (
    <div
      className={cn(
        'relative w-[204px] rounded-xl border bg-[#1B1C2B]/95 p-3 backdrop-blur-md transition-all duration-200',
        statusStyles.border,
        statusStyles.glow,
        dimmed && 'opacity-30'
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-[#10121D] !bg-[#A64D65]"
      />

      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4A0A7]/15',
              statusStyles.iconBg
            )}
          >
            <DeviceIcon type={device.type} className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#F5EFF2]">
              {device.name}
            </p>
            <p className="truncate text-[10px] text-[#9D93A8]">
              {device.role || getDeviceTypeLabel(device.type)}
            </p>
          </div>
        </div>

        {/* Glowing status dot */}
        <span className="relative mt-1 flex h-2.5 w-2.5 shrink-0">
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
              statusStyles.ping
            )}
          />
          <span
            className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', statusStyles.dot)}
          />
        </span>
      </div>

      {/* IP + Fault badge */}
      <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-lg bg-[#10121D]/85 px-2 py-1">
        <span className="font-mono text-[10px] text-[#D4A0A7]">
          {device.ipAddress}
        </span>
        {device.status === 'offline' ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-300">
            <WifiOff className="h-2.5 w-2.5" />
            {device.downstreamAffectedBy ? 'ISOLATED' : 'DOWN'}
          </span>
        ) : device.status === 'warning' ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
            <AlertTriangle className="h-2.5 w-2.5" />
            WARN
          </span>
        ) : (
          <span className="font-mono text-[10px] text-emerald-300">
            {device.bandwidthGbps}G
          </span>
        )}
      </div>

      {/* Telemetry footer */}
      <div className="mt-2 grid grid-cols-3 gap-1 border-t border-[#D4A0A7]/10 pt-2 text-center font-mono text-[10px]">
        <div>
          <span className="block text-[9px] text-[#9D93A8]">RTT</span>
          <span
            className={cn(
              'font-medium',
              device.status === 'offline'
                ? 'text-rose-300'
                : device.latencyMs > 55
                ? 'text-amber-300'
                : 'text-[#F5EFF2]'
            )}
          >
            {device.status === 'offline' ? '—' : `${device.latencyMs}ms`}
          </span>
        </div>
        <div>
          <span className="block text-[9px] text-[#9D93A8]">LOSS</span>
          <span
            className={cn(
              'font-medium',
              device.packetLossPct >= 1 ? 'text-rose-300' : 'text-[#F5EFF2]'
            )}
          >
            {device.packetLossPct}%
          </span>
        </div>
        <div>
          <span className="block text-[9px] text-[#9D93A8]">UTIL</span>
          <span className="font-medium text-[#D4A0A7]">
            {device.status === 'offline' ? '0%' : `${device.bandwidthUtilizationPct}%`}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-[#10121D] !bg-[#D4A0A7]"
      />
    </div>
  )
})
