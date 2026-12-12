import { motion } from 'framer-motion'
import { ArrowRight, GitBranch, ShieldCheck } from 'lucide-react'
import { AnimatedNumber } from '@/components/common/AnimatedNumber'
import { StatusPill } from '@/components/common/StatusPill'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useNetwork } from '@/context/NetworkContext'
import type { NetworkKPIs } from '@/types/network'

export function NetworkHealthCard({ kpis }: { kpis: NetworkKPIs }) {
  const { setActivePage } = useNetwork()

  const radius = 64
  const circumference = 2 * Math.PI * radius
  const progress = Math.min(100, Math.max(0, kpis.healthScore))
  const strokeDashoffset = circumference - (progress / 100) * circumference

  const scoreColor =
    kpis.healthScore >= 85
      ? '#34D399'
      : kpis.healthScore >= 65
      ? '#F59E0B'
      : '#F43F5E'

  const statusLabel =
    kpis.healthScore >= 85
      ? 'Carrier Mesh Optimal'
      : kpis.healthScore >= 65
      ? 'Partial Link Degradation'
      : 'Critical SLA Impact'

  const distribution = [
    {
      label: 'Online',
      status: 'online' as const,
      count: kpis.onlineDevices,
      barColor: 'bg-emerald-400',
    },
    {
      label: 'Warning',
      status: 'warning' as const,
      count: kpis.warningDevices,
      barColor: 'bg-amber-400',
    },
    {
      label: 'Offline',
      status: 'offline' as const,
      count: kpis.offlineDevices,
      barColor: 'bg-rose-500',
    },
  ]

  return (
    <Card className="noc-card-elevated flex h-full flex-col justify-between">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-[#D4A0A7]" />
            Network Health Index
          </CardTitle>
          <CardDescription>
            Composite SLA score across {kpis.totalDevices} managed nodes
          </CardDescription>
        </div>
        <span className="rounded-full border border-[#D4A0A7]/20 bg-[#10121D]/70 px-2.5 py-1 font-mono text-[11px] text-[#D4A0A7]">
          {kpis.totalThroughputGbps} Gbps
        </span>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        {/* Radial Health Gauge */}
        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg className="h-44 w-44 -rotate-90 transform" viewBox="0 0 160 160">
              <defs>
                <linearGradient id="swHealthGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D4A0A7" />
                  <stop offset="50%" stopColor="#A64D65" />
                  <stop offset="100%" stopColor={scoreColor} />
                </linearGradient>
              </defs>
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke="rgba(212, 160, 167, 0.12)"
                strokeWidth="12"
                fill="transparent"
              />
              <motion.circle
                cx="80"
                cy="80"
                r={radius}
                stroke="url(#swHealthGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                fill="transparent"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                style={{
                  filter: `drop-shadow(0 0 10px ${scoreColor}55)`,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9D93A8]">
                Health
              </span>
              <div className="mt-0.5 font-mono text-3xl font-bold tracking-tight text-[#F5EFF2]">
                <AnimatedNumber value={kpis.healthScore} decimals={1} suffix="%" />
              </div>
              <span
                className="mt-1 text-[11px] font-medium"
                style={{ color: scoreColor }}
              >
                {statusLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Device Status Distribution */}
        <div className="space-y-3 rounded-xl border border-[#D4A0A7]/12 bg-[#10121D]/70 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#F5EFF2]">Device Distribution</span>
            <span className="font-mono text-[11px] text-[#9D93A8]">
              {kpis.onlineDevices}/{kpis.totalDevices} nominal
            </span>
          </div>

          <div className="space-y-2.5">
            {distribution.map((item) => {
              const pct =
                kpis.totalDevices > 0
                  ? Math.round((item.count / kpis.totalDevices) * 100)
                  : 0
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <StatusPill status={item.status} />
                    <span className="font-mono text-xs text-[#F5EFF2]">
                      {item.count}{' '}
                      <span className="text-[#9D93A8]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1B1C2B]">
                    <motion.div
                      className={`h-full rounded-full ${item.barColor}`}
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.45 }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full justify-between"
          onClick={() => setActivePage('topology')}
        >
          <span className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#D4A0A7]" />
            Inspect Live Topology
          </span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  )
}
