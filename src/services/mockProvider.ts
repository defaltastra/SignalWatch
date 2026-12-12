import {
  generateInitialTelemetryHistory,
  SCENARIO_LIST,
  SCENARIOS,
} from '@/data/mockNetworkData'
import type {
  FaultSimulationRequest,
  FaultSimulationResponse,
  NetworkAlert,
  NetworkDevice,
  NetworkEvent,
  NetworkKPIs,
  NetworkLink,
  NetworkSettings,
  NetworkSnapshot,
  NetworkTopology,
  TelemetryPoint,
  TopologyNodeData,
  TopologyScenarioId,
  TopologyScenarioMeta,
} from '@/types/network'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function jitter(value: number, delta: number, min: number, max: number, decimals = 1): number {
  const next = clamp(value + (Math.random() - 0.5) * 2 * delta, min, max)
  return Number(next.toFixed(decimals))
}

class MockNetworkEngine {
  private currentScenarioId: TopologyScenarioId = 'multisite'
  private scenarioMeta: TopologyScenarioMeta = clone(SCENARIOS.multisite.meta)
  private baselineDevices = new Map<string, NetworkDevice>()
  private baselineLinks = new Map<string, NetworkLink>()
  private devices: NetworkDevice[] = []
  private nodes: TopologyNodeData[] = []
  private links: NetworkLink[] = []
  private alerts: NetworkAlert[] = []
  private events: NetworkEvent[] = []
  private telemetryHistory: TelemetryPoint[] = generateInitialTelemetryHistory(26)
  private prevKPIs: NetworkKPIs | null = null

  private settings: NetworkSettings = {
    pollingIntervalMs: 2500,
    liveUpdatesEnabled: true,
    topologyAnimations: true,
    latencyThresholdMs: 55,
    packetLossThresholdPct: 1.0,
    healthWarningThresholdPct: 85,
    desktopAlertsEnabled: true,
  }

  constructor() {
    this.loadScenario('multisite')
  }

  private loadScenario(scenarioId: TopologyScenarioId): void {
    const dataset = SCENARIOS[scenarioId]
    this.currentScenarioId = scenarioId
    this.scenarioMeta = clone(dataset.meta)
    this.baselineDevices = new Map(dataset.devices.map((d) => [d.id, clone(d)]))
    this.baselineLinks = new Map(dataset.links.map((l) => [l.id, clone(l)]))
    this.devices = clone(dataset.devices)
    this.nodes = clone(dataset.nodes)
    this.links = clone(dataset.links)
    this.alerts = clone(dataset.alerts)
    this.events = clone(dataset.events)
    this.telemetryHistory = generateInitialTelemetryHistory(26)
    this.prevKPIs = null
    this.recomputeReachabilityAndLinks()
  }

  public switchScenario(scenarioId: TopologyScenarioId): NetworkSnapshot {
    this.loadScenario(scenarioId)
    return this.getSnapshot()
  }

  public getScenarios(): TopologyScenarioMeta[] {
    return clone(SCENARIO_LIST)
  }

  private bfsReachable(includeBackup: boolean, directOfflineIds: Set<string>): Set<string> {
    const rootId = this.devices.some((d) => d.id === 'Internet')
      ? 'Internet'
      : this.devices[0]?.id
    if (!rootId || directOfflineIds.has(rootId)) return new Set()

    const adj = new Map<string, string[]>()
    for (const link of this.links) {
      if (!includeBackup && link.isBackup) continue
      if (directOfflineIds.has(link.source) || directOfflineIds.has(link.target)) continue
      if (!adj.has(link.source)) adj.set(link.source, [])
      if (!adj.has(link.target)) adj.set(link.target, [])
      adj.get(link.source)!.push(link.target)
      adj.get(link.target)!.push(link.source)
    }

    const visited = new Set<string>([rootId])
    const queue: string[] = [rootId]
    while (queue.length > 0) {
      const curr = queue.shift()!
      for (const nxt of adj.get(curr) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt)
          queue.push(nxt)
        }
      }
    }
    return visited
  }

  /**
   * Computes downstream isolation and automatic backup-link failover from the Internet root.
   */
  private recomputeReachabilityAndLinks(): {
    downstreamOfflineIds: string[]
    failoverActivatedLinkIds: string[]
  } {
    const directOfflineIds = new Set(
      this.devices.filter((d) => d.activeFault?.type === 'offline').map((d) => d.id)
    )

    const primaryReachable = this.bfsReachable(false, directOfflineIds)
    const anyReachable = this.bfsReachable(true, directOfflineIds)

    const directOfflineNames = this.devices
      .filter((d) => directOfflineIds.has(d.id))
      .map((d) => d.name)
    const rootCauseLabel =
      directOfflineNames.length > 0 ? directOfflineNames.join(', ') : 'Upstream link'

    const downstreamOfflineIds: string[] = []

    this.devices = this.devices.map((device) => {
      if (directOfflineIds.has(device.id)) {
        return {
          ...device,
          status: 'offline',
          downstreamAffectedBy: null,
        }
      }

      if (!anyReachable.has(device.id)) {
        downstreamOfflineIds.push(device.id)
        return {
          ...device,
          status: 'offline',
          latencyMs: 0,
          packetLossPct: 100,
          bandwidthUtilizationPct: 0,
          signalQualityPct: 0,
          snrDb: 0,
          jitterMs: 0,
          cpuPct: 0,
          memoryPct: 0,
          downstreamAffectedBy: rootCauseLabel,
        }
      }

      // Reachable: recover if it was previously downstream-isolated
      if (device.downstreamAffectedBy) {
        const base = this.baselineDevices.get(device.id) ?? device
        return {
          ...clone(base),
          activeFault: device.activeFault ?? null,
          status: device.activeFault ? 'warning' : 'online',
          downstreamAffectedBy: null,
          lastSeen: new Date().toISOString(),
        }
      }

      return device
    })

    const deviceMap = new Map(this.devices.map((d) => [d.id, d]))
    const failoverActivatedLinkIds: string[] = []

    this.links = this.links.map((link) => {
      const base = this.baselineLinks.get(link.id) ?? link
      const src = deviceMap.get(link.source)
      const dst = deviceMap.get(link.target)
      if (!src || !dst) return link

      if (src.status === 'offline' || dst.status === 'offline') {
        return {
          ...link,
          status: 'down',
          latencyMs: 0,
          utilizationPct: 0,
          packetLossPct: 100,
          failoverActive: false,
        }
      }

      // Check if a backup link is actively carrying failover traffic
      const needsBackup =
        link.isBackup &&
        (!primaryReachable.has(link.source) || !primaryReachable.has(link.target))

      if (needsBackup) {
        failoverActivatedLinkIds.push(link.id)
      }

      if (src.status === 'warning' || dst.status === 'warning') {
        const extraLatency = Math.max(
          src.activeFault?.latencySpikeMs ?? 0,
          dst.activeFault?.latencySpikeMs ?? 0,
          src.status === 'warning' ? src.latencyMs * 0.65 : 0,
          dst.status === 'warning' ? dst.latencyMs * 0.65 : 0
        )
        const maxLoss = Math.max(src.packetLossPct, dst.packetLossPct, base.packetLossPct)
        return {
          ...link,
          status: 'degraded',
          latencyMs: Number(Math.max(base.latencyMs, extraLatency).toFixed(1)),
          utilizationPct: jitter(Math.max(base.utilizationPct, 74), 2.5, 40, 96, 1),
          packetLossPct: Number(maxLoss.toFixed(2)),
          failoverActive: needsBackup,
        }
      }

      return {
        ...link,
        status: 'healthy',
        latencyMs: jitter(base.latencyMs, 0.5, 1.0, 25, 1),
        utilizationPct: needsBackup
          ? jitter(52, 4, 38, 78, 1)
          : jitter(base.utilizationPct, 3.0, link.isBackup ? 1 : 12, 85, 1),
        packetLossPct: jitter(base.packetLossPct, 0.02, 0.0, 0.4, 2),
        failoverActive: needsBackup,
      }
    })

    return { downstreamOfflineIds, failoverActivatedLinkIds }
  }

  public computeKPIs(): NetworkKPIs {
    const totalDevices = this.devices.length
    const onlineDevices = this.devices.filter((d) => d.status === 'online').length
    const warningDevices = this.devices.filter((d) => d.status === 'warning').length
    const offlineDevices = this.devices.filter((d) => d.status === 'offline').length
    const activeAlerts = this.alerts.filter((a) => a.status === 'active').length

    const reachable = this.devices.filter((d) => d.status !== 'offline')
    const avgLatencyMs =
      reachable.length > 0
        ? Number(
            (reachable.reduce((acc, d) => acc + d.latencyMs, 0) / reachable.length).toFixed(1)
          )
        : 0

    const packetLossPct =
      reachable.length > 0
        ? Number(
            (
              reachable.reduce((acc, d) => acc + d.packetLossPct, 0) / reachable.length +
              offlineDevices * 1.4
            ).toFixed(2)
          )
        : 100

    const availabilityPct = Number(
      clamp(((onlineDevices + warningDevices * 0.72) / totalDevices) * 100, 0, 100).toFixed(2)
    )

    const criticalAlerts = this.alerts.filter(
      (a) => a.status === 'active' && a.severity === 'critical'
    ).length
    const healthPenalty =
      offlineDevices * (100 / Math.max(totalDevices, 6)) * 0.85 +
      warningDevices * 3.5 +
      Math.max(0, avgLatencyMs - 25) * 0.25 +
      packetLossPct * 3.5 +
      criticalAlerts * 2.0
    const healthScore = Number(clamp(100 - healthPenalty, 8, 99.9).toFixed(1))

    const totalThroughputGbps = Number(
      reachable
        .reduce((sum, d) => sum + (d.bandwidthGbps * d.bandwidthUtilizationPct) / 100, 0)
        .toFixed(1)
    )

    const prev = this.prevKPIs
    return {
      totalDevices,
      onlineDevices,
      warningDevices,
      offlineDevices,
      activeAlerts,
      avgLatencyMs,
      packetLossPct,
      availabilityPct,
      healthScore,
      totalThroughputGbps,
      trends: {
        latencyDeltaMs: prev ? Number((avgLatencyMs - prev.avgLatencyMs).toFixed(1)) : -0.4,
        availabilityDeltaPct: prev
          ? Number((availabilityPct - prev.availabilityPct).toFixed(2))
          : 0.08,
        alertsDelta: prev ? activeAlerts - prev.activeAlerts : 0,
        throughputDeltaGbps: prev
          ? Number((totalThroughputGbps - prev.totalThroughputGbps).toFixed(1))
          : 0.6,
      },
    }
  }

  public getSnapshot(): NetworkSnapshot {
    this.recomputeReachabilityAndLinks()
    const kpis = this.computeKPIs()
    this.prevKPIs = kpis
    return {
      scenario: clone(this.scenarioMeta),
      scenarios: clone(SCENARIO_LIST),
      devices: clone(this.devices),
      topology: this.getTopology(),
      kpis,
      telemetryHistory: clone(this.telemetryHistory),
      alerts: clone(this.alerts),
      events: clone(this.events),
      timestamp: new Date().toISOString(),
    }
  }

  public getTopology(): NetworkTopology {
    return {
      scenarioId: this.currentScenarioId,
      nodes: clone(this.nodes),
      links: clone(this.links),
      updatedAt: new Date().toISOString(),
    }
  }

  public getSettings(): NetworkSettings {
    return clone(this.settings)
  }

  public updateSettings(partial: Partial<NetworkSettings>): NetworkSettings {
    this.settings = { ...this.settings, ...partial }
    return clone(this.settings)
  }

  public tickTelemetry(): {
    kpis: NetworkKPIs
    telemetryPoint: TelemetryPoint
    devices: NetworkDevice[]
    links: NetworkLink[]
  } {
    const nowIso = new Date().toISOString()

    this.devices = this.devices.map((device) => {
      if (device.status === 'offline') {
        return {
          ...device,
          latencyMs: 0,
          bandwidthUtilizationPct: 0,
          signalQualityPct: 0,
          snrDb: 0,
          jitterMs: 0,
          cpuPct: 0,
          memoryPct: 0,
          packetLossPct: 100,
        }
      }

      const base = this.baselineDevices.get(device.id) ?? device
      const fault = device.activeFault

      if (fault?.type === 'high_latency') {
        const targetLat = fault.latencySpikeMs ?? device.alertLatencyMs
        return {
          ...device,
          latencyMs: jitter(targetLat, 10, 45, 500, 1),
          jitterMs: jitter(16.5, 3.8, 5, 65, 2),
          packetLossPct: jitter(device.packetLossPct, 0.2, 0.2, 5, 2),
          bandwidthUtilizationPct: jitter(device.bandwidthUtilizationPct, 3.1, 35, 97, 1),
          signalQualityPct: jitter(74, 3.0, 55, 88, 1),
          cpuPct: jitter(device.cpuPct, 2.5, 35, 92, 0),
          uptimeSeconds: device.uptimeSeconds + Math.round(this.settings.pollingIntervalMs / 1000),
          lastSeen: nowIso,
        }
      }

      if (fault?.type === 'packet_loss') {
        const targetLoss = fault.packetLossPct ?? 12.5
        return {
          ...device,
          packetLossPct: jitter(targetLoss, 1.5, 1.5, 45, 2),
          latencyMs: jitter(base.latencyMs * 2.1, 4, 12, 140, 1),
          jitterMs: jitter(10.4, 2.2, 3, 35, 2),
          bandwidthUtilizationPct: jitter(base.bandwidthUtilizationPct * 0.78, 3.5, 10, 90, 1),
          signalQualityPct: jitter(68, 3.5, 45, 84, 1),
          snrDb: jitter(18.5, 1.8, 10, 28, 1),
          uptimeSeconds: device.uptimeSeconds + Math.round(this.settings.pollingIntervalMs / 1000),
          lastSeen: nowIso,
        }
      }

      return {
        ...device,
        latencyMs: jitter(base.latencyMs, 1.2, 1.5, base.alertLatencyMs * 0.85, 1),
        packetLossPct: jitter(base.packetLossPct, 0.02, 0, 0.5, 2),
        bandwidthUtilizationPct: jitter(base.bandwidthUtilizationPct, 3.0, 10, 92, 1),
        signalQualityPct: jitter(base.signalQualityPct, 0.7, 80, 99.9, 1),
        snrDb: jitter(base.snrDb, 0.6, 22, 45, 1),
        jitterMs: jitter(base.jitterMs, 0.35, 0.2, 12, 2),
        cpuPct: jitter(base.cpuPct, 2.5, 10, 92, 0),
        memoryPct: jitter(base.memoryPct, 1.2, 20, 90, 0),
        uptimeSeconds: device.uptimeSeconds + Math.round(this.settings.pollingIntervalMs / 1000),
        lastSeen: nowIso,
      }
    })

    this.recomputeReachabilityAndLinks()
    const kpis = this.computeKPIs()
    this.prevKPIs = kpis

    const reachable = this.devices.filter((d) => d.status !== 'offline')
    const avgSignal =
      reachable.length > 0
        ? Number((reachable.reduce((s, d) => s + d.signalQualityPct, 0) / reachable.length).toFixed(1))
        : 0
    const avgJitter =
      reachable.length > 0
        ? Number((reachable.reduce((s, d) => s + d.jitterMs, 0) / reachable.length).toFixed(2))
        : 0

    const ts = new Date()
    const telemetryPoint: TelemetryPoint = {
      timestamp: ts.toISOString(),
      timeLabel: ts.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      avgLatencyMs: kpis.avgLatencyMs,
      bandwidthMbps: Math.round(kpis.totalThroughputGbps * 1000),
      packetLossPct: kpis.packetLossPct,
      availabilityPct: kpis.availabilityPct,
      signalQualityPct: avgSignal,
      jitterMs: avgJitter,
    }

    this.telemetryHistory = [...this.telemetryHistory.slice(-29), telemetryPoint]

    return {
      kpis,
      telemetryPoint,
      devices: clone(this.devices),
      links: clone(this.links),
    }
  }

  public triggerFault(req: FaultSimulationRequest): FaultSimulationResponse {
    const target = this.devices.find((d) => d.id === req.deviceId)
    if (!target) {
      throw new Error(`Device "${req.deviceId}" not found`)
    }

    const nowIso = new Date().toISOString()
    const latencySpike = req.latencyMs ?? target.alertLatencyMs
    const packetLoss = req.packetLossPct ?? 14.5

    let updated: NetworkDevice
    let alert: NetworkAlert
    let event: NetworkEvent

    if (req.faultType === 'offline') {
      updated = {
        ...target,
        status: 'offline',
        latencyMs: 0,
        packetLossPct: 100,
        bandwidthUtilizationPct: 0,
        signalQualityPct: 0,
        snrDb: 0,
        jitterMs: 0,
        cpuPct: 0,
        memoryPct: 0,
        downstreamAffectedBy: null,
        activeFault: {
          type: 'offline',
          injectedAt: nowIso,
          reason: req.reason || 'Simulated link & power loss event',
        },
      }

      alert = {
        id: `alt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        severity: 'critical',
        status: 'active',
        title: `Node Unreachable: ${target.name}`,
        description: `Simulated outage triggered on ${target.name} (${target.ipAddress}). Evaluating downstream isolation & backup failover.`,
        metricValue: 'OFFLINE / 100% loss',
        createdAt: nowIso,
        isSimulated: true,
      }

      event = {
        id: `evt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        category: 'disconnection',
        severity: 'critical',
        title: `${target.name} went OFFLINE (Fault Simulation)`,
        details: req.reason || `Simulated outage on ${target.role} (${target.location}).`,
        timestamp: nowIso,
      }
    } else if (req.faultType === 'high_latency') {
      const isCritical = latencySpike >= target.alertLatencyMs
      updated = {
        ...target,
        status: 'warning',
        latencyMs: latencySpike,
        jitterMs: Number((latencySpike * 0.12).toFixed(2)),
        signalQualityPct: clamp(92 - latencySpike * 0.12, 48, 86),
        lastSeen: nowIso,
        activeFault: {
          type: 'high_latency',
          injectedAt: nowIso,
          latencySpikeMs: latencySpike,
          reason: req.reason || `Simulated congestion (+${latencySpike} ms RTT)`,
        },
      }

      alert = {
        id: `alt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        severity: isCritical ? 'critical' : 'warning',
        status: 'active',
        title: `Latency Breach on ${target.name}`,
        description: `RTT reached ${latencySpike} ms (normal: ${target.normalLatencyMs} ms, alert threshold: ${target.alertLatencyMs} ms).`,
        metricValue: `${latencySpike} ms RTT`,
        createdAt: nowIso,
        isSimulated: true,
      }

      event = {
        id: `evt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        category: 'latency_spike',
        severity: isCritical ? 'critical' : 'warning',
        title: `High Latency Simulated on ${target.name}`,
        details: `Injected ${latencySpike} ms RTT delay on ${target.role} (baseline ${target.normalLatencyMs} ms).`,
        timestamp: nowIso,
      }
    } else {
      const isCritical = packetLoss >= 10
      updated = {
        ...target,
        status: 'warning',
        packetLossPct: packetLoss,
        signalQualityPct: clamp(94 - packetLoss * 2.1, 40, 85),
        snrDb: clamp(32 - packetLoss * 0.85, 11, 29),
        lastSeen: nowIso,
        activeFault: {
          type: 'packet_loss',
          injectedAt: nowIso,
          packetLossPct: packetLoss,
          reason: req.reason || `Simulated frame drop (${packetLoss}% loss)`,
        },
      }

      alert = {
        id: `alt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        severity: isCritical ? 'critical' : 'warning',
        status: 'active',
        title: `Packet Loss Threshold Breach on ${target.name}`,
        description: `Simulated ${packetLoss}% packet drop detected on ${target.name} (${target.ipAddress}).`,
        metricValue: `${packetLoss}% loss`,
        createdAt: nowIso,
        isSimulated: true,
      }

      event = {
        id: `evt-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        category: 'packet_loss',
        severity: isCritical ? 'critical' : 'warning',
        title: `Packet Loss Simulated on ${target.name}`,
        details: `Simulated ${packetLoss}% interface drop fault on ${target.location}.`,
        timestamp: nowIso,
      }
    }

    this.devices = this.devices.map((d) => (d.id === target.id ? updated : d))
    const { downstreamOfflineIds, failoverActivatedLinkIds } =
      this.recomputeReachabilityAndLinks()

    const extraEvents: NetworkEvent[] = []
    if (downstreamOfflineIds.length > 0) {
      extraEvents.push({
        id: `evt-ds-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        category: 'disconnection',
        severity: 'critical',
        title: `${downstreamOfflineIds.length} Downstream Node(s) Isolated`,
        details: `Lost upstream path via ${target.name}: ${downstreamOfflineIds.join(', ')}.`,
        timestamp: nowIso,
      })
    }

    if (failoverActivatedLinkIds.length > 0) {
      extraEvents.push({
        id: `evt-fo-${Date.now().toString().slice(-6)}`,
        deviceId: target.id,
        deviceName: target.name,
        category: 'failover',
        severity: 'warning',
        title: 'Redundant Backup Link Failover Active',
        details: `Traffic rerouted over ${failoverActivatedLinkIds.length} dashed backup link(s) to preserve downstream availability.`,
        timestamp: nowIso,
      })
    }

    this.alerts = [alert, ...this.alerts]
    this.events = [...extraEvents, event, ...this.events]

    const affectedLinkIds = this.links
      .filter((l) => l.source === target.id || l.target === target.id)
      .map((l) => l.id)

    return {
      device: clone(this.devices.find((d) => d.id === target.id) ?? updated),
      alert: clone(alert),
      event: clone(event),
      affectedLinkIds,
      downstreamOfflineIds,
      failoverActivatedLinkIds,
    }
  }

  public restoreDevice(deviceId: string): {
    device: NetworkDevice
    event: NetworkEvent
    resolvedAlertIds: string[]
  } {
    const baseline = this.baselineDevices.get(deviceId)
    const current = this.devices.find((d) => d.id === deviceId)
    if (!current || !baseline) {
      throw new Error(`Device "${deviceId}" not found`)
    }

    const nowIso = new Date().toISOString()
    const restored: NetworkDevice = {
      ...clone(baseline),
      status: 'online',
      lastSeen: nowIso,
      activeFault: null,
      downstreamAffectedBy: null,
    }

    this.devices = this.devices.map((d) => (d.id === deviceId ? restored : d))
    this.recomputeReachabilityAndLinks()

    const resolvedAlertIds: string[] = []
    this.alerts = this.alerts.map((a) => {
      if (a.deviceId === deviceId && a.status !== 'resolved') {
        resolvedAlertIds.push(a.id)
        return { ...a, status: 'resolved', resolvedAt: nowIso }
      }
      return a
    })

    const finalDevice = this.devices.find((d) => d.id === deviceId) ?? restored

    const event: NetworkEvent = {
      id: `evt-${Date.now().toString().slice(-6)}`,
      deviceId: restored.id,
      deviceName: restored.name,
      category: 'recovery',
      severity: 'info',
      title: `${restored.name} Restored to Normal Operation`,
      details: `Interfaces converged; RTT stabilized at ${restored.latencyMs} ms (baseline ${restored.normalLatencyMs} ms).`,
      timestamp: nowIso,
    }

    this.events = [event, ...this.events]

    return {
      device: clone(finalDevice),
      event: clone(event),
      resolvedAlertIds,
    }
  }

  public restoreAllFaults(): { restoredCount: number; event: NetworkEvent } {
    const faulted = this.devices.filter((d) => d.activeFault || d.status !== 'online')
    for (const d of faulted) {
      const base = this.baselineDevices.get(d.id)
      if (base) {
        this.devices = this.devices.map((item) =>
          item.id === d.id ? { ...clone(base), lastSeen: new Date().toISOString() } : item
        )
      }
    }
    this.recomputeReachabilityAndLinks()

    const nowIso = new Date().toISOString()
    this.alerts = this.alerts.map((a) =>
      a.status !== 'resolved' && a.isSimulated ? { ...a, status: 'resolved', resolvedAt: nowIso } : a
    )

    const event: NetworkEvent = {
      id: `evt-${Date.now().toString().slice(-6)}`,
      deviceId: this.devices[0]?.id ?? 'Internet',
      deviceName: this.scenarioMeta.shortName,
      category: 'recovery',
      severity: 'info',
      title: 'Full Scenario Recovery Executed',
      details: `Restored ${faulted.length} device(s) across ${this.scenarioMeta.name}.`,
      timestamp: nowIso,
    }
    this.events = [event, ...this.events]
    return { restoredCount: faulted.length, event: clone(event) }
  }

  public acknowledgeAlert(alertId: string, operator = 'Oussama E. (NOC)'): NetworkAlert {
    const nowIso = new Date().toISOString()
    let found: NetworkAlert | null = null
    this.alerts = this.alerts.map((a) => {
      if (a.id === alertId) {
        found = {
          ...a,
          status: a.status === 'resolved' ? 'resolved' : 'acknowledged',
          acknowledgedAt: nowIso,
          acknowledgedBy: operator,
        }
        return found
      }
      return a
    })
    if (!found) throw new Error(`Alert "${alertId}" not found`)
    return clone(found)
  }

  public resolveAlert(alertId: string): NetworkAlert {
    const nowIso = new Date().toISOString()
    let found: NetworkAlert | null = null
    this.alerts = this.alerts.map((a) => {
      if (a.id === alertId) {
        found = {
          ...a,
          status: 'resolved',
          resolvedAt: nowIso,
        }
        return found
      }
      return a
    })
    if (!found) throw new Error(`Alert "${alertId}" not found`)
    return clone(found)
  }

  public acknowledgeAllAlerts(operator = 'Oussama E. (NOC)'): NetworkAlert[] {
    const nowIso = new Date().toISOString()
    this.alerts = this.alerts.map((a) =>
      a.status === 'active'
        ? { ...a, status: 'acknowledged', acknowledgedAt: nowIso, acknowledgedBy: operator }
        : a
    )
    return clone(this.alerts)
  }
}

export const mockEngine = new MockNetworkEngine()
