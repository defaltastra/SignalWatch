export type TopologyScenarioId = 'tree' | 'star' | 'redundant' | 'multisite'

export interface TopologyScenarioMeta {
  id: TopologyScenarioId
  name: string
  shortName: string
  description: string
  deviceCount: number
  linkCount: number
  backupLinksCount: number
}

export type DeviceType =
  | 'cloud'
  | 'gateway'
  | 'router'
  | 'firewall'
  | 'switch'
  | 'access_point'
  | 'server'
  | 'pc'
  | 'endpoint'

export type DeviceStatus = 'online' | 'warning' | 'offline'

export type LinkStatus = 'healthy' | 'degraded' | 'down'

export type LinkType = 'wan-100m' | 'ethernet-1g' | 'fiber-100g' | 'fiber-10g' | 'microwave' | 'uplink'

export type SeverityLevel = 'critical' | 'warning' | 'info'

export type AlertStatus = 'active' | 'acknowledged' | 'resolved'

export type EventCategory =
  | 'disconnection'
  | 'latency_spike'
  | 'packet_loss'
  | 'recovery'
  | 'fault_simulation'
  | 'failover'
  | 'system'

export type FaultType = 'offline' | 'high_latency' | 'packet_loss'

export interface ActiveFault {
  type: FaultType
  injectedAt: string
  latencySpikeMs?: number
  packetLossPct?: number
  reason: string
}

export interface NetworkDevice {
  id: string
  name: string
  hostname: string
  type: DeviceType
  role: string
  status: DeviceStatus
  ipAddress: string
  location: string
  region: string
  vendor: string
  model: string
  firmware: string
  normalLatencyMs: number
  alertLatencyMs: number
  latencyMs: number
  packetLossPct: number
  bandwidthGbps: number
  bandwidthUtilizationPct: number
  signalQualityPct: number
  snrDb: number
  jitterMs: number
  cpuPct: number
  memoryPct: number
  uptimeSeconds: number
  interfacesCount: number
  lastSeen: string
  activeFault?: ActiveFault | null
  downstreamAffectedBy?: string | null
}

export interface TopologyNodePosition {
  x: number
  y: number
}

export interface TopologyNodeData {
  deviceId: string
  tier: 'wan' | 'core' | 'distribution' | 'access' | 'edge'
  position: TopologyNodePosition
}

export interface NetworkLink {
  id: string
  source: string
  target: string
  sourceInterface: string
  targetInterface: string
  status: LinkStatus
  latencyMs: number
  bandwidthGbps: number
  utilizationPct: number
  packetLossPct: number
  linkType: LinkType
  cable: string
  isBackup: boolean
  failoverActive?: boolean
}

export interface NetworkTopology {
  scenarioId: TopologyScenarioId
  nodes: TopologyNodeData[]
  links: NetworkLink[]
  updatedAt: string
}

export interface TelemetryPoint {
  timestamp: string
  timeLabel: string
  avgLatencyMs: number
  bandwidthMbps: number
  packetLossPct: number
  availabilityPct: number
  signalQualityPct: number
  jitterMs: number
}

export interface NetworkKPIs {
  totalDevices: number
  onlineDevices: number
  warningDevices: number
  offlineDevices: number
  activeAlerts: number
  avgLatencyMs: number
  packetLossPct: number
  availabilityPct: number
  healthScore: number
  totalThroughputGbps: number
  trends: {
    latencyDeltaMs: number
    availabilityDeltaPct: number
    alertsDelta: number
    throughputDeltaGbps: number
  }
}

export interface NetworkAlert {
  id: string
  deviceId: string
  deviceName: string
  severity: SeverityLevel
  status: AlertStatus
  title: string
  description: string
  metricValue?: string
  createdAt: string
  acknowledgedAt?: string
  acknowledgedBy?: string
  resolvedAt?: string
  isSimulated?: boolean
}

export interface NetworkEvent {
  id: string
  deviceId: string
  deviceName: string
  category: EventCategory
  severity: SeverityLevel
  title: string
  details: string
  timestamp: string
}

export interface FaultSimulationRequest {
  deviceId: string
  faultType: FaultType
  latencyMs?: number
  packetLossPct?: number
  reason?: string
}

export interface FaultSimulationResponse {
  device: NetworkDevice
  alert: NetworkAlert
  event: NetworkEvent
  affectedLinkIds: string[]
  downstreamOfflineIds?: string[]
  failoverActivatedLinkIds?: string[]
}

export interface NetworkSettings {
  pollingIntervalMs: number
  liveUpdatesEnabled: boolean
  topologyAnimations: boolean
  latencyThresholdMs: number
  packetLossThresholdPct: number
  healthWarningThresholdPct: number
  desktopAlertsEnabled: boolean
}

export interface NetworkSnapshot {
  scenario: TopologyScenarioMeta
  scenarios: TopologyScenarioMeta[]
  devices: NetworkDevice[]
  topology: NetworkTopology
  kpis: NetworkKPIs
  telemetryHistory: TelemetryPoint[]
  alerts: NetworkAlert[]
  events: NetworkEvent[]
  timestamp: string
}

export type WebSocketMessage =
  | {
      type: 'telemetry_update'
      payload: {
        kpis: NetworkKPIs
        telemetryPoint: TelemetryPoint
        devices: NetworkDevice[]
        links: NetworkLink[]
      }
    }
  | { type: 'alert_created'; payload: NetworkAlert }
  | { type: 'alert_updated'; payload: NetworkAlert }
  | { type: 'device_updated'; payload: NetworkDevice }
  | { type: 'event_logged'; payload: NetworkEvent }

export interface ApiErrorResponse {
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
  timestamp: string
}

export type AppPage =
  | 'overview'
  | 'topology'
  | 'monitoring'
  | 'simulator'
  | 'alerts'
  | 'settings'
  | 'creators'
