import { cn } from '@/lib/utils'
import type { DeviceStatus, LinkStatus, SeverityLevel } from '@/types/network'

interface StatusPillProps {
  status: DeviceStatus | LinkStatus
  showLabel?: boolean
  size?: 'sm' | 'md'
  className?: string
}

const STATUS_CONFIG: Record<
  DeviceStatus | LinkStatus,
  { label: string; dot: string; ring: string; badge: string }
> = {
  online: {
    label: 'Online',
    dot: 'bg-emerald-400',
    ring: 'bg-emerald-400',
    badge: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
  },
  healthy: {
    label: 'Healthy',
    dot: 'bg-emerald-400',
    ring: 'bg-emerald-400',
    badge: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
  },
  warning: {
    label: 'Warning',
    dot: 'bg-amber-400',
    ring: 'bg-amber-400',
    badge: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  },
  degraded: {
    label: 'Degraded',
    dot: 'bg-amber-400',
    ring: 'bg-amber-400',
    badge: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  },
  offline: {
    label: 'Offline',
    dot: 'bg-rose-500',
    ring: 'bg-rose-500',
    badge: 'border-rose-500/35 bg-rose-500/14 text-rose-300',
  },
  down: {
    label: 'Down',
    dot: 'bg-rose-500',
    ring: 'bg-rose-500',
    badge: 'border-rose-500/35 bg-rose-500/14 text-rose-300',
  },
}

export function StatusPill({
  status,
  showLabel = true,
  size = 'sm',
  className,
}: StatusPillProps) {
  const cfg = STATUS_CONFIG[status]
  const isPulsing = status === 'online' || status === 'healthy' || status === 'warning' || status === 'degraded' || status === 'offline'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        cfg.badge,
        className
      )}
    >
      <span className="relative flex h-2 w-2">
        {isPulsing && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-70',
              cfg.ring
            )}
          />
        )}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', cfg.dot)} />
      </span>
      {showLabel && <span>{cfg.label}</span>}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: SeverityLevel }) {
  const map: Record<SeverityLevel, { label: string; cls: string }> = {
    critical: {
      label: 'Critical',
      cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    },
    warning: {
      label: 'Warning',
      cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    },
    info: {
      label: 'Info',
      cls: 'border-[#A64D65]/45 bg-[#713047]/30 text-[#D4A0A7]',
    },
  }
  const item = map[severity]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider',
        item.cls
      )}
    >
      {item.label}
    </span>
  )
}
