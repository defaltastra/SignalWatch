import { env } from '@/config/env'
import { mockEngine } from '@/services/mockProvider'
import type { WebSocketMessage } from '@/types/network'

type MessageHandler = (message: WebSocketMessage) => void

/**
 * Unified real-time telemetry stream client.
 * In mock mode, emits simulated WebSocket telemetry frames on the configured interval.
 * In backend mode, connects to FastAPI WebSocket (`VITE_WS_URL`) with automatic reconnect.
 */
export class TelemetryStreamClient {
  private timer: number | null = null
  private ws: WebSocket | null = null
  private reconnectTimer: number | null = null
  private intervalMs: number = env.telemetryIntervalMs
  private handler: MessageHandler | null = null
  private active = false

  public start(intervalMs: number, handler: MessageHandler): void {
    this.stop()
    this.intervalMs = intervalMs
    this.handler = handler
    this.active = true

    if (env.useMockData) {
      this.startMockLoop()
    } else {
      this.connectWebSocket()
    }
  }

  public updateInterval(intervalMs: number): void {
    this.intervalMs = intervalMs
    if (this.active && env.useMockData) {
      if (this.timer !== null) window.clearInterval(this.timer)
      this.startMockLoop()
    }
  }

  public stop(): void {
    this.active = false
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  private startMockLoop(): void {
    this.timer = window.setInterval(() => {
      if (!this.active || !this.handler) return
      const tick = mockEngine.tickTelemetry()
      this.handler({
        type: 'telemetry_update',
        payload: tick,
      })
    }, this.intervalMs)
  }

  private connectWebSocket(): void {
    if (!this.active) return
    try {
      const ws = new WebSocket(env.wsUrl)
      this.ws = ws

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as WebSocketMessage
          this.handler?.(parsed)
        } catch {
          // Ignore malformed frame
        }
      }

      ws.onclose = () => {
        if (!this.active) return
        this.reconnectTimer = window.setTimeout(() => this.connectWebSocket(), 3000)
      }

      ws.onerror = () => {
        ws.close()
      }
    } catch {
      this.reconnectTimer = window.setTimeout(() => this.connectWebSocket(), 3000)
    }
  }
}
