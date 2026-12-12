import {
  Cloud,
  Cpu,
  Globe,
  Monitor,
  Network,
  RadioTower,
  Router,
  Server,
  Shield,
  Wifi,
} from 'lucide-react'
import type { DeviceType } from '@/types/network'

export function DeviceIcon({
  type,
  className = 'h-4 w-4',
}: {
  type: DeviceType
  className?: string
}) {
  switch (type) {
    case 'cloud':
      return <Cloud className={className} />
    case 'gateway':
      return <Globe className={className} />
    case 'router':
      return <Router className={className} />
    case 'firewall':
      return <Shield className={className} />
    case 'switch':
      return <Network className={className} />
    case 'access_point':
      return <Wifi className={className} />
    case 'server':
      return <Server className={className} />
    case 'pc':
      return <Monitor className={className} />
    case 'endpoint':
      return <RadioTower className={className} />
    default:
      return <Cpu className={className} />
  }
}

export function getDeviceTypeLabel(type: DeviceType): string {
  switch (type) {
    case 'cloud':
      return 'WAN Cloud'
    case 'gateway':
      return 'Core Gateway'
    case 'router':
      return 'Router'
    case 'firewall':
      return 'Firewall'
    case 'switch':
      return 'Switch'
    case 'access_point':
      return 'Access Point'
    case 'server':
      return 'Server'
    case 'pc':
      return 'Workstation'
    case 'endpoint':
      return 'Edge Endpoint'
  }
}
