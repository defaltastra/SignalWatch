import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react'
import { AnimatePresence } from 'framer-motion'
import {
  Eye,
  EyeOff,
  GitBranch,
  Maximize2,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import {
  NetworkNode,
  type NetworkFlowNode,
} from '@/components/topology/NetworkNode'
import { NodeInspectorPanel } from '@/components/topology/NodeInspectorPanel'
import {
  SignalEdge,
  type SignalFlowEdge,
} from '@/components/topology/SignalEdge'
import { Button } from '@/components/ui/button'
import { useNetwork } from '@/context/NetworkContext'
import { cn } from '@/lib/utils'
import type { DeviceStatus, NetworkDevice } from '@/types/network'

const nodeTypes = {
  networkDevice: NetworkNode,
}

const edgeTypes = {
  signalEdge: SignalEdge,
}

function TopologyCanvasInner() {
  const {
    scenario,
    scenarios,
    switchScenario,
    devices,
    topology,
    settings,
    selectedDeviceId,
    setSelectedDeviceId,
    setActivePage,
  } = useNetwork()

  const { fitView } = useReactFlow()
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('all')
  const [showLabels, setShowLabels] = useState(true)

  const deviceMap = useMemo(
    () => new Map(devices.map((d) => [d.id, d])),
    [devices]
  )

  const buildNodes = useCallback((): NetworkFlowNode[] => {
    return topology.nodes
      .map((nodePos) => {
        const device = deviceMap.get(nodePos.deviceId)
        if (!device) return null
        const dimmed =
          statusFilter !== 'all' && device.status !== statusFilter
        return {
          id: device.id,
          type: 'networkDevice' as const,
          position: nodePos.position,
          data: {
            device,
            tier: nodePos.tier,
            isSelected: selectedDeviceId === device.id,
            dimmed,
          },
        }
      })
      .filter((n): n is NetworkFlowNode => n !== null)
  }, [topology.nodes, deviceMap, statusFilter, selectedDeviceId])

  const buildEdges = useCallback((): SignalFlowEdge[] => {
    return topology.links.map((link) => {
      const highlighted =
        selectedDeviceId !== null &&
        (link.source === selectedDeviceId || link.target === selectedDeviceId)
      return {
        id: link.id,
        source: link.source,
        target: link.target,
        type: 'signalEdge' as const,
        data: {
          link,
          showLabels,
          animated: settings.topologyAnimations,
          highlighted,
        },
      }
    })
  }, [topology.links, selectedDeviceId, showLabels, settings.topologyAnimations])

  const [nodes, setNodes, onNodesChange] = useNodesState<NetworkFlowNode>(buildNodes())
  const [edges, setEdges, onEdgesChange] = useEdgesState<SignalFlowEdge>(buildEdges())

  // Reset coordinates when switching scenarios and preserve dragged positions within the same scenario
  useEffect(() => {
    setNodes(buildNodes())
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.14, duration: 350 })
    }, 50)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topology.scenarioId])

  useEffect(() => {
    setNodes((currentNodes) => {
      const existingPos = new Map(currentNodes.map((n) => [n.id, n.position]))
      return buildNodes().map((nextNode) => ({
        ...nextNode,
        position: existingPos.get(nextNode.id) ?? nextNode.position,
      }))
    })
  }, [buildNodes, setNodes])

  useEffect(() => {
    setEdges(buildEdges())
  }, [buildEdges, setEdges])

  const handleResetLayout = () => {
    setNodes(buildNodes())
    window.setTimeout(() => {
      void fitView({ padding: 0.14, duration: 400 })
    }, 40)
  }

  const selectedDevice = selectedDeviceId
    ? deviceMap.get(selectedDeviceId) ?? null
    : null

  const counts = useMemo(
    () => ({
      online: devices.filter((d) => d.status === 'online').length,
      warning: devices.filter((d) => d.status === 'warning').length,
      offline: devices.filter((d) => d.status === 'offline').length,
      degradedLinks: topology.links.filter((l) => l.status !== 'healthy').length,
      failoverLinks: topology.links.filter((l) => l.failoverActive).length,
    }),
    [devices, topology.links]
  )

  return (
    <div className="flex flex-col gap-4">
      {/* Scenario Switcher Bar */}
      <div className="noc-card flex flex-col justify-between gap-3 rounded-2xl px-4 py-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-[#D4A0A7]">
            <GitBranch className="h-3.5 w-3.5" />
            Topology:
          </span>
          {scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => void switchScenario(s.id)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                scenario.id === s.id
                  ? 'border-[#D4A0A7]/45 bg-gradient-to-r from-[#713047] to-[#A64D65]/75 text-[#F5EFF2] shadow-md'
                  : 'border-[#D4A0A7]/14 bg-[#10121D]/80 text-[#9D93A8] hover:border-[#D4A0A7]/30 hover:text-[#F5EFF2]'
              )}
            >
              {s.shortName} ({s.deviceCount})
            </button>
          ))}
        </div>
        <p className="text-xs text-[#9D93A8]">{scenario.description}</p>
      </div>

      {/* Topology Controls Toolbar */}
      <div className="noc-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${devices.length})` },
              { id: 'online', label: `Online (${counts.online})` },
              { id: 'warning', label: `Warning (${counts.warning})` },
              { id: 'offline', label: `Offline (${counts.offline})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                statusFilter === tab.id
                  ? 'border-[#D4A0A7]/35 bg-[#713047]/55 text-[#F5EFF2]'
                  : 'border-[#D4A0A7]/12 bg-[#10121D]/70 text-[#9D93A8] hover:text-[#F5EFF2]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowLabels((v) => !v)}
          >
            {showLabels ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide Link Labels
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Show Link Labels
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void fitView({ padding: 0.14, duration: 400 })}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fit View
          </Button>
          <Button size="sm" variant="secondary" onClick={handleResetLayout}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Layout
          </Button>
          <Button size="sm" onClick={() => setActivePage('simulator')}>
            <ShieldAlert className="h-3.5 w-3.5" />
            Fault Simulator
          </Button>
        </div>
      </div>

      {/* Main Canvas + Side Inspector */}
      <div className="flex flex-col gap-4 xl:h-[calc(100vh-290px)] xl:min-h-[590px] xl:flex-row">
        <div className="noc-card relative h-[560px] flex-1 overflow-hidden rounded-2xl xl:h-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodeClick={(_evt, node) => setSelectedDeviceId(node.id)}
            onPaneClick={() => setSelectedDeviceId(null)}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            minZoom={0.3}
            maxZoom={1.75}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1.2}
              color="rgba(212, 160, 167, 0.18)"
            />
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(n) => {
                const dev = (n.data as { device?: NetworkDevice })?.device
                if (dev?.status === 'offline') return '#F43F5E'
                if (dev?.status === 'warning') return '#F59E0B'
                return '#A64D65'
              }}
              maskColor="rgba(16, 18, 29, 0.72)"
            />
          </ReactFlow>

          {/* Floating Legend */}
          <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#D4A0A7]/18 bg-[#10121D]/90 px-3.5 py-2 text-[11px] backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-[#F5EFF2]">
              <span className="h-2 w-2 rounded-full bg-[#A64D65]" />
              Primary Link
            </span>
            <span className="flex items-center gap-1.5 text-[#9D93A8]">
              <span className="h-0.5 w-3 border-t border-dashed border-[#9D93A8]" />
              Backup Standby
            </span>
            {counts.failoverLinks > 0 && (
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Failover Active ({counts.failoverLinks})
              </span>
            )}
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Degraded ({counts.degradedLinks})
            </span>
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Offline / Down
            </span>
          </div>
        </div>

        <AnimatePresence>
          {selectedDevice && (
            <NodeInspectorPanel
              device={selectedDevice}
              links={topology.links}
              onClose={() => setSelectedDeviceId(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function TopologyPage() {
  return (
    <ReactFlowProvider>
      <TopologyCanvasInner />
    </ReactFlowProvider>
  )
}
