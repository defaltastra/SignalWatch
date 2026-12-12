import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react'
import { cn } from '@/lib/utils'
import type { NetworkLink } from '@/types/network'

export type SignalEdgeData = {
  link: NetworkLink
  showLabels: boolean
  animated: boolean
  highlighted: boolean
}

export type SignalFlowEdge = Edge<SignalEdgeData, 'signalEdge'>

export function SignalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<SignalFlowEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })

  const link = data?.link
  const status = link?.status ?? 'healthy'
  const isBackup = Boolean(link?.isBackup)
  const failoverActive = Boolean(link?.failoverActive)
  const showLabels = data?.showLabels ?? true
  const animated = data?.animated ?? true
  const highlighted = data?.highlighted ?? false

  const strokeColor =
    status === 'down'
      ? '#F43F5E'
      : failoverActive
      ? '#34D399'
      : status === 'degraded'
      ? '#F59E0B'
      : isBackup
      ? '#9D93A8'
      : highlighted
      ? '#D4A0A7'
      : '#A64D65'

  const pulseColor = failoverActive
    ? '#A7F3D0'
    : status === 'degraded'
    ? '#FDE68A'
    : highlighted
    ? '#F5EFF2'
    : '#D4A0A7'

  const speedLabel =
    link && link.bandwidthGbps < 1
      ? `${Math.round(link.bandwidthGbps * 1000)}M`
      : `${link?.bandwidthGbps ?? 1}G`

  return (
    <>
      {(status !== 'healthy' || highlighted || failoverActive) && (
        <path
          d={edgePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={status === 'down' ? 6 : 7}
          strokeOpacity={failoverActive ? 0.28 : 0.2}
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: highlighted || failoverActive ? 2.6 : isBackup ? 1.6 : 1.9,
          strokeDasharray:
            status === 'down' ? '5 5' : isBackup ? '6 5' : undefined,
          opacity: status === 'down' ? 0.75 : isBackup && !failoverActive ? 0.65 : 0.9,
        }}
      />

      {animated && status !== 'down' && (!isBackup || failoverActive) && (
        <path
          d={edgePath}
          fill="none"
          stroke={pulseColor}
          strokeWidth={highlighted || failoverActive ? 2.4 : 1.8}
          strokeDasharray="4 10"
          strokeLinecap="round"
          className={
            status === 'degraded' || failoverActive
              ? 'animate-signal-flow'
              : 'animate-signal-flow-slow'
          }
          style={{ opacity: status === 'degraded' || failoverActive ? 0.95 : 0.72 }}
        />
      )}

      {showLabels && link && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className={cn(
              'rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium shadow-md backdrop-blur-md',
              status === 'down'
                ? 'border-rose-500/50 bg-[#1B1C2B]/95 text-rose-300'
                : failoverActive
                ? 'border-emerald-400/60 bg-[#1B1C2B]/95 text-emerald-300'
                : status === 'degraded'
                ? 'border-amber-500/45 bg-[#1B1C2B]/95 text-amber-300'
                : isBackup
                ? 'border-[#9D93A8]/35 bg-[#10121D]/90 text-[#9D93A8]'
                : highlighted
                ? 'border-[#D4A0A7]/50 bg-[#292033]/95 text-[#F5EFF2]'
                : 'border-[#D4A0A7]/18 bg-[#10121D]/90 text-[#9D93A8]'
            )}
          >
            {status === 'down'
              ? 'LINK DOWN'
              : failoverActive
              ? `FAILOVER • ${link.latencyMs}ms`
              : isBackup
              ? `BACKUP • ${speedLabel}`
              : `${link.latencyMs}ms • ${speedLabel}`}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
