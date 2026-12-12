import { useState } from 'react'
import { Database, Radio, Save, ServerCog, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { env } from '@/config/env'
import { useNetwork } from '@/context/NetworkContext'

export function SettingsPage() {
  const { settings, updateSettings } = useNetwork()

  const [pollingIntervalMs, setPollingIntervalMs] = useState(
    settings.pollingIntervalMs
  )
  const [liveUpdatesEnabled, setLiveUpdatesEnabled] = useState(
    settings.liveUpdatesEnabled
  )
  const [topologyAnimations, setTopologyAnimations] = useState(
    settings.topologyAnimations
  )
  const [latencyThresholdMs, setLatencyThresholdMs] = useState(
    settings.latencyThresholdMs
  )
  const [packetLossThresholdPct, setPacketLossThresholdPct] = useState(
    settings.packetLossThresholdPct
  )
  const [healthWarningThresholdPct, setHealthWarningThresholdPct] = useState(
    settings.healthWarningThresholdPct
  )

  const handleSave = async () => {
    await updateSettings({
      pollingIntervalMs,
      liveUpdatesEnabled,
      topologyAnimations,
      latencyThresholdMs,
      packetLossThresholdPct,
      healthWarningThresholdPct,
    })
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Telemetry & Animation Preferences */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#D4A0A7]" />
            Telemetry &amp; Threshold Configuration
          </CardTitle>
          <CardDescription>
            Control streaming update frequency, topology motion, and SLA alert limits
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex items-center justify-between rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-4">
            <div>
              <p className="text-sm font-medium text-[#F5EFF2]">
                Live Telemetry Streaming
              </p>
              <p className="text-xs text-[#9D93A8]">
                Continuously update charts, device RTT, and mesh links
              </p>
            </div>
            <Switch
              checked={liveUpdatesEnabled}
              onCheckedChange={setLiveUpdatesEnabled}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-4">
            <div>
              <p className="text-sm font-medium text-[#F5EFF2]">
                Topology Signal Flow Animations
              </p>
              <p className="text-xs text-[#9D93A8]">
                Render animated packet pulses along healthy and degraded connections
              </p>
            </div>
            <Switch
              checked={topologyAnimations}
              onCheckedChange={setTopologyAnimations}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#F5EFF2]">
                Telemetry Cadence
              </span>
              <span className="font-mono text-[#D4A0A7]">
                {(pollingIntervalMs / 1000).toFixed(1)}s interval
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1000, 2500, 5000, 10000].map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => setPollingIntervalMs(ms)}
                  className={`rounded-lg border py-2 font-mono text-xs transition cursor-pointer ${
                    pollingIntervalMs === ms
                      ? 'border-[#D4A0A7]/45 bg-[#713047]/55 text-[#F5EFF2]'
                      : 'border-[#D4A0A7]/14 bg-[#10121D]/75 text-[#9D93A8] hover:text-[#F5EFF2]'
                  }`}
                >
                  {ms / 1000}s
                </button>
              ))}
            </div>
          </div>

          {/* Threshold Sliders */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#9D93A8]">Latency Warn</span>
                <span className="font-mono text-[#D4A0A7]">
                  {latencyThresholdMs} ms
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={150}
                step={5}
                value={latencyThresholdMs}
                onChange={(e) => setLatencyThresholdMs(Number(e.target.value))}
                className="mt-3 w-full accent-[#A64D65] cursor-pointer"
              />
            </div>

            <div className="rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#9D93A8]">Loss Warn</span>
                <span className="font-mono text-[#D4A0A7]">
                  {packetLossThresholdPct}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={packetLossThresholdPct}
                onChange={(e) => setPacketLossThresholdPct(Number(e.target.value))}
                className="mt-3 w-full accent-[#A64D65] cursor-pointer"
              />
            </div>

            <div className="rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-3.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#9D93A8]">Health Warn</span>
                <span className="font-mono text-[#D4A0A7]">
                  {healthWarningThresholdPct}%
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                step={1}
                value={healthWarningThresholdPct}
                onChange={(e) =>
                  setHealthWarningThresholdPct(Number(e.target.value))
                }
                className="mt-3 w-full accent-[#A64D65] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={() => void handleSave()}>
              <Save className="h-4 w-4" />
              Save NOC Configuration
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Backend Integration Profile */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ServerCog className="h-4 w-4 text-[#D4A0A7]" />
            FastAPI Integration Profile
          </CardTitle>
          <CardDescription>
            Configured via Vite environment variables (.env)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#D4A0A7]/18 bg-[#292033]/60 p-3.5">
            <div className="flex items-center gap-2.5">
              <Database className="h-4 w-4 text-[#D4A0A7]" />
              <span className="text-xs font-medium text-[#F5EFF2]">
                Active Data Provider
              </span>
            </div>
            <Badge variant={env.useMockData ? 'default' : 'online'}>
              {env.useMockData ? 'Mock Telemetry Engine' : 'Live FastAPI Backend'}
            </Badge>
          </div>

          <div className="space-y-2.5 rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/80 p-4 font-mono text-xs">
            <div>
              <span className="block text-[10px] text-[#9D93A8]">
                VITE_USE_MOCK_DATA
              </span>
              <span className="text-[#D4A0A7]">{String(env.useMockData)}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#9D93A8]">
                VITE_API_BASE_URL
              </span>
              <span className="break-all text-[#F5EFF2]">{env.apiBaseUrl}</span>
            </div>
            <div>
              <span className="block text-[10px] text-[#9D93A8]">
                VITE_WS_URL
              </span>
              <span className="break-all text-[#F5EFF2]">{env.wsUrl}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/65 p-3.5 text-xs leading-relaxed text-[#9D93A8]">
            <p className="flex items-center gap-1.5 font-semibold text-[#F5EFF2]">
              <Radio className="h-3.5 w-3.5 text-[#D4A0A7]" />
              Switching to FastAPI
            </p>
            <p className="mt-1">
              Set <code className="text-[#D4A0A7]">VITE_USE_MOCK_DATA=false</code> in{' '}
              <code className="text-[#D4A0A7]">.env</code> and point{' '}
              <code className="text-[#D4A0A7]">VITE_API_BASE_URL</code> and{' '}
              <code className="text-[#D4A0A7]">VITE_WS_URL</code> to your Python FastAPI
              service. Full contracts are documented in{' '}
              <code className="text-[#D4A0A7]">README.md</code>.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
