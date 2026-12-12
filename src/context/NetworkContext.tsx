import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ToastStack, type ToastItem } from '@/components/common/ToastStack'
import { SCENARIO_LIST, SCENARIOS } from '@/data/mockNetworkData'
import { networkApi } from '@/services/api'
import { TelemetryStreamClient } from '@/services/websocket'
import type {
  AppPage,
  FaultSimulationRequest,
  NetworkAlert,
  NetworkDevice,
  NetworkEvent,
  NetworkKPIs,
  NetworkSettings,
  NetworkTopology,
  TelemetryPoint,
  TopologyScenarioId,
  TopologyScenarioMeta,
} from '@/types/network'

interface NetworkContextValue {
  activePage: AppPage
  setActivePage: (page: AppPage) => void
  selectedDeviceId: string | null
  setSelectedDeviceId: (id: string | null) => void
  scenario: TopologyScenarioMeta
  scenarios: TopologyScenarioMeta[]
  switchScenario: (scenarioId: TopologyScenarioId) => Promise<void>
  devices: NetworkDevice[]
  topology: NetworkTopology
  kpis: NetworkKPIs | null
  telemetryHistory: TelemetryPoint[]
  alerts: NetworkAlert[]
  events: NetworkEvent[]
  settings: NetworkSettings
  isLoading: boolean
  error: string | null
  refreshSnapshot: () => Promise<void>
  triggerFault: (req: FaultSimulationRequest) => Promise<void>
  restoreDevice: (deviceId: string) => Promise<void>
  restoreAllFaults: () => Promise<void>
  acknowledgeAlert: (alertId: string) => Promise<void>
  resolveAlert: (alertId: string) => Promise<void>
  acknowledgeAllAlerts: () => Promise<void>
  updateSettings: (partial: Partial<NetworkSettings>) => Promise<void>
  pushToast: (toast: Omit<ToastItem, 'id'>) => void
  inspectDeviceInTopology: (deviceId: string) => void
}

const DEFAULT_SETTINGS: NetworkSettings = {
  pollingIntervalMs: 2500,
  liveUpdatesEnabled: true,
  topologyAnimations: true,
  latencyThresholdMs: 55,
  packetLossThresholdPct: 1.0,
  healthWarningThresholdPct: 85,
  desktopAlertsEnabled: true,
}

const NetworkContext = createContext<NetworkContextValue | null>(null)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [activePage, setActivePage] = useState<AppPage>('overview')
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)

  const [scenario, setScenario] = useState<TopologyScenarioMeta>(SCENARIOS.multisite.meta)
  const [scenarios, setScenarios] = useState<TopologyScenarioMeta[]>(SCENARIO_LIST)
  const [devices, setDevices] = useState<NetworkDevice[]>([])
  const [topology, setTopology] = useState<NetworkTopology>({
    scenarioId: 'multisite',
    nodes: [],
    links: [],
    updatedAt: new Date().toISOString(),
  })
  const [kpis, setKpis] = useState<NetworkKPIs | null>(null)
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>([])
  const [alerts, setAlerts] = useState<NetworkAlert[]>([])
  const [events, setEvents] = useState<NetworkEvent[]>([])
  const [settings, setSettings] = useState<NetworkSettings>(DEFAULT_SETTINGS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const streamRef = useRef<TelemetryStreamClient | null>(null)

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4400)
  }, [])

  const applySnapshot = useCallback(
    (snapshot: Awaited<ReturnType<typeof networkApi.getSnapshot>>) => {
      setScenario(snapshot.scenario)
      setScenarios(snapshot.scenarios)
      setDevices(snapshot.devices)
      setTopology(snapshot.topology)
      setKpis(snapshot.kpis)
      setTelemetryHistory(snapshot.telemetryHistory)
      setAlerts(snapshot.alerts)
      setEvents(snapshot.events)
    },
    []
  )

  const refreshSnapshot = useCallback(async () => {
    try {
      setError(null)
      const [snapshot, loadedSettings] = await Promise.all([
        networkApi.getSnapshot(),
        networkApi.getSettings(),
      ])
      applySnapshot(snapshot)
      setSettings(loadedSettings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load telemetry snapshot')
    } finally {
      setIsLoading(false)
    }
  }, [applySnapshot])

  useEffect(() => {
    void refreshSnapshot()
  }, [refreshSnapshot])

  useEffect(() => {
    if (isLoading) return

    if (!streamRef.current) {
      streamRef.current = new TelemetryStreamClient()
    }
    const client = streamRef.current

    if (!settings.liveUpdatesEnabled) {
      client.stop()
      return
    }

    client.start(settings.pollingIntervalMs, (msg) => {
      if (msg.type === 'telemetry_update') {
        setKpis(msg.payload.kpis)
        setDevices(msg.payload.devices)
        setTopology((prev) => ({
          ...prev,
          links: msg.payload.links,
          updatedAt: msg.payload.telemetryPoint.timestamp,
        }))
        setTelemetryHistory((prev) => [...prev.slice(-29), msg.payload.telemetryPoint])
      } else if (msg.type === 'alert_created') {
        setAlerts((prev) => [msg.payload, ...prev])
      } else if (msg.type === 'alert_updated') {
        setAlerts((prev) => prev.map((a) => (a.id === msg.payload.id ? msg.payload : a)))
      } else if (msg.type === 'device_updated') {
        setDevices((prev) => prev.map((d) => (d.id === msg.payload.id ? msg.payload : d)))
      } else if (msg.type === 'event_logged') {
        setEvents((prev) => [msg.payload, ...prev])
      }
    })

    return () => {
      client.stop()
    }
  }, [isLoading, settings.liveUpdatesEnabled, settings.pollingIntervalMs])

  const switchScenario = useCallback(
    async (scenarioId: TopologyScenarioId) => {
      const snapshot = await networkApi.selectScenario(scenarioId)
      setSelectedDeviceId(null)
      applySnapshot(snapshot)
      pushToast({
        title: `Loaded ${snapshot.scenario.name}`,
        description: snapshot.scenario.description,
        variant: 'info',
      })
    },
    [applySnapshot, pushToast]
  )

  const triggerFault = useCallback(
    async (req: FaultSimulationRequest) => {
      const res = await networkApi.simulateFault(req)
      const snapshot = await networkApi.getSnapshot()
      applySnapshot(snapshot)

      const extraNote =
        res.failoverActivatedLinkIds && res.failoverActivatedLinkIds.length > 0
          ? ' Backup link failover activated.'
          : res.downstreamOfflineIds && res.downstreamOfflineIds.length > 0
          ? ` ${res.downstreamOfflineIds.length} downstream node(s) isolated.`
          : ''

      pushToast({
        title: res.alert.title,
        description: `${res.alert.description}${extraNote}`,
        variant: res.alert.severity === 'critical' ? 'critical' : 'warning',
      })
    },
    [applySnapshot, pushToast]
  )

  const restoreDevice = useCallback(
    async (deviceId: string) => {
      const res = await networkApi.restoreDevice(deviceId)
      const snapshot = await networkApi.getSnapshot()
      applySnapshot(snapshot)

      pushToast({
        title: `${res.device.name} Restored`,
        description: 'Device links and telemetry returned to nominal baseline.',
        variant: 'success',
      })
    },
    [applySnapshot, pushToast]
  )

  const restoreAllFaults = useCallback(async () => {
    const res = await networkApi.restoreAllFaults()
    const snapshot = await networkApi.getSnapshot()
    applySnapshot(snapshot)

    pushToast({
      title: 'All Network Faults Cleared',
      description:
        res.restoredCount > 0
          ? `${res.restoredCount} device(s) restored to healthy operation.`
          : 'All managed nodes are already operating normally.',
      variant: 'success',
    })
  }, [applySnapshot, pushToast])

  const acknowledgeAlert = useCallback(
    async (alertId: string) => {
      const updated = await networkApi.acknowledgeAlert(alertId)
      const nextKpis = await networkApi.getKPIs()
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)))
      setKpis(nextKpis)
      pushToast({
        title: 'Alert Acknowledged',
        description: `${updated.deviceName}: ${updated.title}`,
        variant: 'info',
      })
    },
    [pushToast]
  )

  const resolveAlert = useCallback(
    async (alertId: string) => {
      const updated = await networkApi.resolveAlert(alertId)
      const nextKpis = await networkApi.getKPIs()
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)))
      setKpis(nextKpis)
      pushToast({
        title: 'Alert Marked Resolved',
        description: `${updated.deviceName} incident closed.`,
        variant: 'success',
      })
    },
    [pushToast]
  )

  const acknowledgeAllAlerts = useCallback(async () => {
    const updated = await networkApi.acknowledgeAllAlerts()
    const nextKpis = await networkApi.getKPIs()
    setAlerts(updated)
    setKpis(nextKpis)
    pushToast({
      title: 'All Active Alerts Acknowledged',
      description: 'NOC acknowledgement logged for active incidents.',
      variant: 'info',
    })
  }, [pushToast])

  const updateSettings = useCallback(
    async (partial: Partial<NetworkSettings>) => {
      const next = await networkApi.updateSettings(partial)
      setSettings(next)
      pushToast({
        title: 'NOC Preferences Saved',
        description: 'Telemetry polling and threshold rules updated.',
        variant: 'info',
      })
    },
    [pushToast]
  )

  const inspectDeviceInTopology = useCallback((deviceId: string) => {
    setSelectedDeviceId(deviceId)
    setActivePage('topology')
  }, [])

  const value = useMemo<NetworkContextValue>(
    () => ({
      activePage,
      setActivePage,
      selectedDeviceId,
      setSelectedDeviceId,
      scenario,
      scenarios,
      switchScenario,
      devices,
      topology,
      kpis,
      telemetryHistory,
      alerts,
      events,
      settings,
      isLoading,
      error,
      refreshSnapshot,
      triggerFault,
      restoreDevice,
      restoreAllFaults,
      acknowledgeAlert,
      resolveAlert,
      acknowledgeAllAlerts,
      updateSettings,
      pushToast,
      inspectDeviceInTopology,
    }),
    [
      activePage,
      selectedDeviceId,
      scenario,
      scenarios,
      switchScenario,
      devices,
      topology,
      kpis,
      telemetryHistory,
      alerts,
      events,
      settings,
      isLoading,
      error,
      refreshSnapshot,
      triggerFault,
      restoreDevice,
      restoreAllFaults,
      acknowledgeAlert,
      resolveAlert,
      acknowledgeAllAlerts,
      updateSettings,
      pushToast,
      inspectDeviceInTopology,
    ]
  )

  return (
    <NetworkContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </NetworkContext.Provider>
  )
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext)
  if (!ctx) throw new Error('useNetwork must be used inside NetworkProvider')
  return ctx
}
