import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ExternalLink,
  Linkedin,
  Network,
  RadioTower,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface CreatorProfile {
  name: string
  initials: string
  role: string
  image: string
  linkedinUrl: string
  bio: string
  focusAreas: string[]
  highlights: string[]
  icon: React.ComponentType<{ className?: string }>
}

const CREATORS: CreatorProfile[] = [
  {
    name: 'Oussama El Harti',
    initials: 'OE',
    role: 'Cybersecurity Engineering & Full-Stack Development',
    image: '/creators/oussama.png',
    linkedinUrl: 'https://www.linkedin.com/in/oussama-el-harti-b65682249/',
    bio: 'Architects resilient full-stack telemetry platforms, real-time incident pipelines, and security-first network observability interfaces.',
    focusAreas: [
      'Full-Stack Architecture',
      'Cybersecurity & Threat Resilience',
      'Real-Time Telemetry & API Design',
      'React & TypeScript Systems',
    ],
    highlights: [
      'SignalWatch Frontend Architecture & State Engine',
      'Fault Simulation & Incident Triage Workflow',
      'FastAPI REST & WebSocket Contract Design',
    ],
    icon: ShieldCheck,
  },
  {
    name: 'Racha Achi',
    initials: 'RA',
    role: 'Telecommunications Engineering & Network Systems',
    image: '/creators/racha.png',
    linkedinUrl: 'https://www.linkedin.com/in/racha-achi-794023320/',
    bio: 'Designs multi-tier telecom topologies, carrier-grade routing models, optical/5G backhaul telemetry, and SLA degradation heuristics.',
    focusAreas: [
      'Telecom Network Topologies',
      'Optical, 5G RAN & RF Backhaul',
      'QoS, Latency & Packet Loss Modeling',
      'NOC Operations & SLA Engineering',
    ],
    highlights: [
      '4-Tier Carrier Mesh & Link Modeling',
      'Signal Quality, SNR & Jitter Telemetry Specs',
      'Realistic Telecom Fault & Recovery Scenarios',
    ],
    icon: RadioTower,
  },
]

function CreatorAvatar({
  src,
  alt,
  initials,
}: {
  src: string
  alt: string
  initials: string
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-[#D4A0A7]/35 bg-gradient-to-br from-[#713047] to-[#292033] shadow-[0_12px_30px_-8px_rgba(166,77,101,0.6)] sm:h-32 sm:w-32">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-2xl font-bold text-[#F5EFF2]">
          {initials}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />
    </div>
  )
}

export function CreatorsPage() {
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <Card className="noc-card-elevated overflow-hidden">
        <CardContent className="relative p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4A0A7]/25 bg-[#713047]/35 px-3 py-1 text-xs font-medium text-[#D4A0A7]">
                <Sparkles className="h-3.5 w-3.5" />
                Built by Engineering &amp; Telecom Specialists
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#F5EFF2] sm:text-3xl">
                The Team Behind Signal<span className="text-[#D4A0A7]">Watch</span>
              </h2>
              <p className="text-sm leading-relaxed text-[#9D93A8]">
                SignalWatch combines telecommunications network engineering with modern
                full-stack cybersecurity and observability design to deliver a
                carrier-grade NOC and fault-simulation workbench.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex">
              <div className="rounded-xl border border-[#D4A0A7]/18 bg-[#10121D]/75 px-4 py-3">
                <Network className="h-4 w-4 text-[#D4A0A7]" />
                <p className="mt-1.5 font-mono text-sm font-bold text-[#F5EFF2]">
                  4 Topologies
                </p>
                <p className="text-[11px] text-[#9D93A8]">Tree, Star, HA, Multi-Site</p>
              </div>
              <div className="rounded-xl border border-[#D4A0A7]/18 bg-[#10121D]/75 px-4 py-3">
                <Terminal className="h-4 w-4 text-[#D4A0A7]" />
                <p className="mt-1.5 font-mono text-sm font-bold text-[#F5EFF2]">
                  FastAPI Ready
                </p>
                <p className="text-[11px] text-[#9D93A8]">REST + WebSocket</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Creator Cards */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {CREATORS.map((creator, idx) => {
          const RoleIcon = creator.icon
          return (
            <motion.div
              key={creator.name}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.08 }}
            >
              <Card className="noc-card-elevated h-full transition-all duration-200 hover:border-[#D4A0A7]/35">
                <CardContent className="flex h-full flex-col justify-between gap-6 p-6">
                  <div className="space-y-5">
                    {/* Top row: Avatar + Name + LinkedIn */}
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                      <CreatorAvatar
                        src={creator.image}
                        alt={creator.name}
                        initials={creator.initials}
                      />

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xl font-bold tracking-tight text-[#F5EFF2]">
                            {creator.name}
                          </h3>
                        </div>

                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#D4A0A7]">
                          <RoleIcon className="h-4 w-4 shrink-0" />
                          <span>{creator.role}</span>
                        </p>

                        <p className="text-xs leading-relaxed text-[#9D93A8]">
                          {creator.bio}
                        </p>
                      </div>
                    </div>

                    {/* Focus areas */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9D93A8]">
                        Core Expertise
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {creator.focusAreas.map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Contributions */}
                    <div className="rounded-xl border border-[#D4A0A7]/14 bg-[#10121D]/75 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4A0A7]">
                        SignalWatch Contributions
                      </p>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-[#F5EFF2]">
                        {creator.highlights.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#A64D65]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* LinkedIn CTA */}
                  <div className="flex items-center justify-between border-t border-[#D4A0A7]/12 pt-4">
                    <span className="font-mono text-[11px] text-[#9D93A8]">
                      Connect on LinkedIn
                    </span>
                    <Button asChild size="sm">
                      <a
                        href={creator.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Linkedin className="h-3.5 w-3.5" />
                        LinkedIn Profile
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
