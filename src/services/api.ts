import { env } from '@/config/env'
import { mockEngine } from '@/services/mockProvider'
import type {
  FaultSimulationRequest,
  FaultSimulationResponse,
  NetworkAlert,
  NetworkDevice,
  NetworkEvent,
  NetworkKPIs,
  NetworkSettings,
  NetworkSnapshot,
  NetworkTopology,
  TelemetryPoint,
  TopologyScenarioId,
  TopologyScenarioMeta,
} from '@/types/network'

async function httpRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    let message = `API Error ${response.status}`
    try {
      const errBody = await response.json()
      message = errBody?.error?.message ?? errBody?.detail ?? message
    } catch {
      // Fallback to status message
    }
    throw new Error(message)
  }

  return (await response.json()) as T
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Centralized SignalWatch API service.
 * Switches cleanly between local mock telemetry and FastAPI REST endpoints via VITE_USE_MOCK_DATA.
 */
export const networkApi = {
  async getSnapshot(): Promise<NetworkSnapshot> {
    if (env.useMockData) {
      await delay(280)
      return mockEngine.getSnapshot()
    }
    return httpRequest<NetworkSnapshot>('/network/snapshot')
  },

  async getScenarios(): Promise<TopologyScenarioMeta[]> {
    if (env.useMockData) {
      return mockEngine.getScenarios()
    }
    return httpRequest<TopologyScenarioMeta[]>('/scenarios')
  },

  async selectScenario(scenarioId: TopologyScenarioId): Promise<NetworkSnapshot> {
    if (env.useMockData) {
      await delay(140)
      return mockEngine.switchScenario(scenarioId)
    }
    return httpRequest<NetworkSnapshot>(`/scenarios/${scenarioId}/activate`, {
      method: 'POST',
    })
  },

  async getDevices(): Promise<NetworkDevice[]> {
    if (env.useMockData) {
      return mockEngine.getSnapshot().devices
    }
    return httpRequest<NetworkDevice[]>('/devices')
  },

  async getTopology(): Promise<NetworkTopology> {
    if (env.useMockData) {
      return mockEngine.getTopology()
    }
    return httpRequest<NetworkTopology>('/topology')
  },

  async getKPIs(): Promise<NetworkKPIs> {
    if (env.useMockData) {
      return mockEngine.computeKPIs()
    }
    return httpRequest<NetworkKPIs>('/metrics/kpis')
  },

  async getTelemetryHistory(limit = 30): Promise<TelemetryPoint[]> {
    if (env.useMockData) {
      return mockEngine.getSnapshot().telemetryHistory.slice(-limit)
    }
    return httpRequest<TelemetryPoint[]>(`/metrics/history?limit=${limit}`)
  },

  async getAlerts(): Promise<NetworkAlert[]> {
    if (env.useMockData) {
      return mockEngine.getSnapshot().alerts
    }
    return httpRequest<NetworkAlert[]>('/alerts')
  },

  async acknowledgeAlert(alertId: string, acknowledgedBy?: string): Promise<NetworkAlert> {
    if (env.useMockData) {
      return mockEngine.acknowledgeAlert(alertId, acknowledgedBy)
    }
    return httpRequest<NetworkAlert>(`/alerts/${alertId}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ acknowledgedBy }),
    })
  },

  async resolveAlert(alertId: string): Promise<NetworkAlert> {
    if (env.useMockData) {
      return mockEngine.resolveAlert(alertId)
    }
    return httpRequest<NetworkAlert>(`/alerts/${alertId}/resolve`, {
      method: 'POST',
    })
  },

  async acknowledgeAllAlerts(): Promise<NetworkAlert[]> {
    if (env.useMockData) {
      return mockEngine.acknowledgeAllAlerts()
    }
    return httpRequest<NetworkAlert[]>('/alerts/acknowledge-all', {
      method: 'POST',
    })
  },

  async getEvents(limit = 50): Promise<NetworkEvent[]> {
    if (env.useMockData) {
      return mockEngine.getSnapshot().events.slice(0, limit)
    }
    return httpRequest<NetworkEvent[]>(`/events?limit=${limit}`)
  },

  async simulateFault(payload: FaultSimulationRequest): Promise<FaultSimulationResponse> {
    if (env.useMockData) {
      await delay(140)
      return mockEngine.triggerFault(payload)
    }
    return httpRequest<FaultSimulationResponse>('/simulator/faults', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async restoreDevice(
    deviceId: string
  ): Promise<{ device: NetworkDevice; event: NetworkEvent; resolvedAlertIds: string[] }> {
    if (env.useMockData) {
      await delay(140)
      return mockEngine.restoreDevice(deviceId)
    }
    return httpRequest(`/simulator/restore/${deviceId}`, {
      method: 'POST',
    })
  },

  async restoreAllFaults(): Promise<{ restoredCount: number; event: NetworkEvent }> {
    if (env.useMockData) {
      await delay(160)
      return mockEngine.restoreAllFaults()
    }
    return httpRequest('/simulator/restore-all', {
      method: 'POST',
    })
  },

  async getSettings(): Promise<NetworkSettings> {
    if (env.useMockData) {
      return mockEngine.getSettings()
    }
    return httpRequest<NetworkSettings>('/settings')
  },

  async updateSettings(partial: Partial<NetworkSettings>): Promise<NetworkSettings> {
    if (env.useMockData) {
      return mockEngine.updateSettings(partial)
    }
    return httpRequest<NetworkSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(partial),
    })
  },
}
