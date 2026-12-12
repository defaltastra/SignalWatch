import type {
  DeviceType,
  NetworkAlert,
  NetworkDevice,
  NetworkEvent,
  NetworkLink,
  TelemetryPoint,
  TopologyNodeData,
  TopologyScenarioId,
  TopologyScenarioMeta,
} from '@/types/network'

const now = Date.now()
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString()

export interface ScenarioDataset {
  meta: TopologyScenarioMeta
  devices: NetworkDevice[]
  nodes: TopologyNodeData[]
  links: NetworkLink[]
  alerts: NetworkAlert[]
  events: NetworkEvent[]
}

interface DeviceSeed {
  id: string
  type: DeviceType
  role: string
  ip: string
  site: string
  region: string
  normalMs: number
  alertMs: number
  bwGbps?: number
  utilPct?: number
  vendor?: string
  model?: string
}

function makeDevice(seed: DeviceSeed, idx: number): NetworkDevice {
  const vendorByType: Record<DeviceType, { vendor: string; model: string; fw: string; ifc: number }> = {
    cloud: { vendor: 'Tier-1 Carrier', model: 'WAN Transit Cloud', fw: 'BGP-4 / MPLS', ifc: 8 },
    gateway: { vendor: 'Cisco', model: 'ASR 1006-X', fw: 'IOS XE 17.9', ifc: 16 },
    router: { vendor: 'Cisco', model: 'ISR 4451-X', fw: 'IOS XE 17.12', ifc: 12 },
    firewall: { vendor: 'Fortinet', model: 'FortiGate 200F', fw: 'FortiOS 7.4.3', ifc: 16 },
    switch: { vendor: 'Arista', model: '720XP-48ZC2', fw: 'EOS 4.31.1F', ifc: 48 },
    access_point: { vendor: 'Aruba', model: 'AP-635 Wi-Fi 6E', fw: 'AOS 10.6', ifc: 2 },
    server: { vendor: 'Dell', model: 'PowerEdge R660', fw: 'Ubuntu 24.04 LTS', ifc: 4 },
    pc: { vendor: 'Lenovo', model: 'ThinkStation P3', fw: 'Linux NOC OS', ifc: 2 },
    endpoint: { vendor: 'Ericsson', model: 'AIR 6449', fw: 'RAN 24.Q2', ifc: 4 },
  }
  const hw = vendorByType[seed.type]
  const bw =
    seed.bwGbps ??
    (seed.type === 'cloud'
      ? 10
      : seed.type === 'router'
      ? 1
      : seed.type === 'firewall'
      ? 1
      : seed.type === 'switch'
      ? 1
      : 1)

  const defaultUtil =
    seed.type === 'cloud'
      ? 42
      : seed.type === 'router'
      ? 54
      : seed.type === 'firewall'
      ? 48
      : seed.type === 'switch'
      ? 51
      : seed.type === 'server'
      ? 38
      : 29

  return {
    id: seed.id,
    name: seed.id,
    hostname: `${seed.id.toLowerCase()}.${seed.site.toLowerCase().replace(/\s+/g, '-')}.signalwatch.net`,
    type: seed.type,
    role: seed.role,
    status: 'online',
    ipAddress: seed.ip,
    location: seed.site,
    region: seed.region,
    vendor: seed.vendor ?? hw.vendor,
    model: seed.model ?? hw.model,
    firmware: hw.fw,
    normalLatencyMs: seed.normalMs,
    alertLatencyMs: seed.alertMs,
    latencyMs: seed.normalMs,
    packetLossPct: seed.type === 'cloud' ? 0.01 : 0.04,
    bandwidthGbps: bw,
    bandwidthUtilizationPct: seed.utilPct ?? defaultUtil + (idx % 4) * 3,
    signalQualityPct: seed.type === 'access_point' ? 94.5 : 98.6,
    snrDb: seed.type === 'access_point' ? 32.4 : 40.2,
    jitterMs: seed.type === 'cloud' ? 0.6 : 1.3,
    cpuPct: 24 + ((idx * 7) % 32),
    memoryPct: 39 + ((idx * 5) % 28),
    uptimeSeconds: 1_450_000 + idx * 142_000,
    interfacesCount: hw.ifc,
    lastSeen: minsAgo(0),
    activeFault: null,
    downstreamAffectedBy: null,
  }
}

interface LinkSeed {
  id: string
  from: string
  to: string
  cable: string
  isBackup?: boolean
  latencyMs?: number
}

function makeLink(seed: LinkSeed, idx: number): NetworkLink {
  const isWan = seed.cable.toLowerCase().includes('wan')
  const bw = isWan ? 0.1 : 1
  return {
    id: seed.id,
    source: seed.from,
    target: seed.to,
    sourceInterface: isWan ? `wan0/${idx}` : `Gi0/1/${idx}`,
    targetInterface: isWan ? `Gi0/0/0` : `Gi0/2/${idx}`,
    status: 'healthy',
    latencyMs: seed.latencyMs ?? (isWan ? 10 : 5),
    bandwidthGbps: bw,
    utilizationPct: seed.isBackup ? 2.0 : 34 + ((idx * 6) % 36),
    packetLossPct: 0.02,
    linkType: isWan ? 'wan-100m' : 'ethernet-1g',
    cable: seed.cable,
    isBackup: Boolean(seed.isBackup),
    failoverActive: false,
  }
}

// ============================================================================
// TOPOLOGY 1: TREE (Tree topology.drawio + T1_Tree sheet)
// ============================================================================
const TREE_SCENARIO: ScenarioDataset = {
  meta: {
    id: 'tree',
    name: 'Topology 1: Tree',
    shortName: 'T1 • Tree',
    description: 'Simple hierarchy. If SW1 fails, only AP1 and SRV1 go down.',
    deviceCount: 8,
    linkCount: 7,
    backupLinksCount: 0,
  },
  devices: [
    makeDevice({ id: 'Internet', type: 'cloud', role: 'External network', ip: 'WAN-Cloud', site: 'External WAN', region: 'Global Transit', normalMs: 4, alertMs: 60 }, 0),
    makeDevice({ id: 'R1', type: 'router', role: 'Gateway', ip: '192.168.1.1', site: 'Core Rack', region: 'Campus Ring', normalMs: 10, alertMs: 100 }, 1),
    makeDevice({ id: 'SW1', type: 'switch', role: 'Distribution side 1', ip: '192.168.1.2', site: 'Side 1 IDF', region: 'Campus Ring', normalMs: 5, alertMs: 50 }, 2),
    makeDevice({ id: 'SW2', type: 'switch', role: 'Distribution side 2', ip: '192.168.1.3', site: 'Side 2 IDF', region: 'Campus Ring', normalMs: 5, alertMs: 50 }, 3),
    makeDevice({ id: 'AP1', type: 'access_point', role: 'Wi-Fi (side 1)', ip: '192.168.1.11', site: 'Side 1 Floor', region: 'Campus Ring', normalMs: 15, alertMs: 100 }, 4),
    makeDevice({ id: 'SRV1', type: 'server', role: 'Web server', ip: '192.168.1.21', site: 'Side 1 Rack', region: 'Campus Ring', normalMs: 20, alertMs: 100 }, 5),
    makeDevice({ id: 'AP2', type: 'access_point', role: 'Wi-Fi (side 2)', ip: '192.168.1.12', site: 'Side 2 Floor', region: 'Campus Ring', normalMs: 15, alertMs: 100 }, 6),
    makeDevice({ id: 'SRV2', type: 'server', role: 'Database server', ip: '192.168.1.22', site: 'Side 2 Rack', region: 'Campus Ring', normalMs: 20, alertMs: 100 }, 7),
  ],
  nodes: [
    { deviceId: 'Internet', tier: 'wan', position: { x: 430, y: 20 } },
    { deviceId: 'R1', tier: 'core', position: { x: 430, y: 170 } },
    { deviceId: 'SW1', tier: 'distribution', position: { x: 200, y: 340 } },
    { deviceId: 'SW2', tier: 'distribution', position: { x: 660, y: 340 } },
    { deviceId: 'AP1', tier: 'edge', position: { x: 60, y: 520 } },
    { deviceId: 'SRV1', tier: 'edge', position: { x: 310, y: 520 } },
    { deviceId: 'AP2', tier: 'edge', position: { x: 550, y: 520 } },
    { deviceId: 'SRV2', tier: 'edge', position: { x: 800, y: 520 } },
  ],
  links: [
    makeLink({ id: 't1-lnk-1', from: 'Internet', to: 'R1', cable: 'WAN 100 Mbps', latencyMs: 10 }, 1),
    makeLink({ id: 't1-lnk-2', from: 'R1', to: 'SW1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 2),
    makeLink({ id: 't1-lnk-3', from: 'R1', to: 'SW2', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 3),
    makeLink({ id: 't1-lnk-4', from: 'SW1', to: 'AP1', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 4),
    makeLink({ id: 't1-lnk-5', from: 'SW1', to: 'SRV1', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 5),
    makeLink({ id: 't1-lnk-6', from: 'SW2', to: 'AP2', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 6),
    makeLink({ id: 't1-lnk-7', from: 'SW2', to: 'SRV2', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 7),
  ],
  alerts: [
    {
      id: 'alt-t1-1',
      deviceId: 'SW1',
      deviceName: 'SW1',
      severity: 'info',
      status: 'active',
      title: 'Tree Topology Ready for Fault Testing',
      description: 'Try taking SW1 offline in Fault Simulator: AP1 and SRV1 will isolate while SW2 branch remains online.',
      metricValue: '5 ms baseline',
      createdAt: minsAgo(4),
      isSimulated: false,
    },
  ],
  events: [
    {
      id: 'evt-t1-1',
      deviceId: 'R1',
      deviceName: 'R1',
      category: 'system',
      severity: 'info',
      title: 'Tree Topology Loaded (8 nodes / 7 links)',
      details: 'Hierarchical distribution across SW1 (Side 1) and SW2 (Side 2).',
      timestamp: minsAgo(4),
    },
  ],
}

// ============================================================================
// TOPOLOGY 2: STAR (Star topology.drawio + T2_Star sheet)
// ============================================================================
const STAR_SCENARIO: ScenarioDataset = {
  meta: {
    id: 'star',
    name: 'Topology 2: Star',
    shortName: 'T2 • Star',
    description: 'Everything hangs off one central switch. SW1 is a single point of failure.',
    deviceCount: 7,
    linkCount: 6,
    backupLinksCount: 0,
  },
  devices: [
    makeDevice({ id: 'Internet', type: 'cloud', role: 'External network', ip: 'WAN-Cloud', site: 'External WAN', region: 'Global Transit', normalMs: 4, alertMs: 60 }, 0),
    makeDevice({ id: 'R1', type: 'router', role: 'Gateway', ip: '192.168.1.1', site: 'Edge Rack', region: 'Single Site', normalMs: 10, alertMs: 100 }, 1),
    makeDevice({ id: 'SW1', type: 'switch', role: 'Central switch', ip: '192.168.1.2', site: 'MDF Core', region: 'Single Site', normalMs: 5, alertMs: 50 }, 2),
    makeDevice({ id: 'AP1', type: 'access_point', role: 'Wi-Fi 1', ip: '192.168.1.11', site: 'North Wing', region: 'Single Site', normalMs: 15, alertMs: 100 }, 3),
    makeDevice({ id: 'AP2', type: 'access_point', role: 'Wi-Fi 2', ip: '192.168.1.12', site: 'South Wing', region: 'Single Site', normalMs: 15, alertMs: 100 }, 4),
    makeDevice({ id: 'SRV1', type: 'server', role: 'Web server', ip: '192.168.1.21', site: 'App Rack', region: 'Single Site', normalMs: 20, alertMs: 100 }, 5),
    makeDevice({ id: 'SRV2', type: 'server', role: 'Database server', ip: '192.168.1.22', site: 'DB Rack', region: 'Single Site', normalMs: 20, alertMs: 100 }, 6),
  ],
  nodes: [
    { deviceId: 'Internet', tier: 'wan', position: { x: 430, y: 20 } },
    { deviceId: 'R1', tier: 'core', position: { x: 430, y: 170 } },
    { deviceId: 'SW1', tier: 'distribution', position: { x: 430, y: 335 } },
    { deviceId: 'AP1', tier: 'edge', position: { x: 60, y: 525 } },
    { deviceId: 'SRV1', tier: 'edge', position: { x: 305, y: 525 } },
    { deviceId: 'SRV2', tier: 'edge', position: { x: 555, y: 525 } },
    { deviceId: 'AP2', tier: 'edge', position: { x: 800, y: 525 } },
  ],
  links: [
    makeLink({ id: 't2-lnk-1', from: 'Internet', to: 'R1', cable: 'WAN 100 Mbps', latencyMs: 10 }, 1),
    makeLink({ id: 't2-lnk-2', from: 'R1', to: 'SW1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 2),
    makeLink({ id: 't2-lnk-3', from: 'SW1', to: 'AP1', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 3),
    makeLink({ id: 't2-lnk-4', from: 'SW1', to: 'AP2', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 4),
    makeLink({ id: 't2-lnk-5', from: 'SW1', to: 'SRV1', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 5),
    makeLink({ id: 't2-lnk-6', from: 'SW1', to: 'SRV2', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 6),
  ],
  alerts: [
    {
      id: 'alt-t2-1',
      deviceId: 'SW1',
      deviceName: 'SW1',
      severity: 'warning',
      status: 'active',
      title: 'Single Point of Failure Detected (SW1)',
      description: 'All 4 edge endpoints depend on central switch SW1 with zero redundant uplink.',
      metricValue: 'SPOF Risk',
      createdAt: minsAgo(7),
      isSimulated: false,
    },
  ],
  events: [
    {
      id: 'evt-t2-1',
      deviceId: 'SW1',
      deviceName: 'SW1',
      category: 'system',
      severity: 'info',
      title: 'Star Topology Loaded (7 nodes / 6 links)',
      details: 'Central hub SW1 aggregates AP1, AP2, SRV1, and SRV2.',
      timestamp: minsAgo(7),
    },
  ],
}

// ============================================================================
// TOPOLOGY 3: REDUNDANT (Redundant topology.drawio + T3_Redundant sheet)
// ============================================================================
const REDUNDANT_SCENARIO: ScenarioDataset = {
  meta: {
    id: 'redundant',
    name: 'Topology 3: Redundant',
    shortName: 'T3 • Redundant',
    description: 'Two routers and two switches cross-connected. If R1 fails, traffic goes through R2.',
    deviceCount: 9,
    linkCount: 11,
    backupLinksCount: 2,
  },
  devices: [
    makeDevice({ id: 'Internet', type: 'cloud', role: 'External network', ip: 'WAN-Cloud', site: 'External WAN', region: 'Dual Carrier', normalMs: 4, alertMs: 60 }, 0),
    makeDevice({ id: 'R1', type: 'router', role: 'Gateway', ip: '192.168.1.1', site: 'Core A', region: 'HA Pair', normalMs: 10, alertMs: 100 }, 1),
    makeDevice({ id: 'R2', type: 'router', role: 'Backup gateway', ip: '192.168.1.4', site: 'Core B', region: 'HA Pair', normalMs: 10, alertMs: 100 }, 2),
    makeDevice({ id: 'SW1', type: 'switch', role: 'Distribution side 1', ip: '192.168.1.2', site: 'Dist Rack 1', region: 'HA Pair', normalMs: 5, alertMs: 50 }, 3),
    makeDevice({ id: 'SW2', type: 'switch', role: 'Distribution side 2', ip: '192.168.1.3', site: 'Dist Rack 2', region: 'HA Pair', normalMs: 5, alertMs: 50 }, 4),
    makeDevice({ id: 'AP1', type: 'access_point', role: 'Wi-Fi (side 1)', ip: '192.168.1.11', site: 'Zone 1', region: 'HA Pair', normalMs: 15, alertMs: 100 }, 5),
    makeDevice({ id: 'SRV1', type: 'server', role: 'Web server', ip: '192.168.1.21', site: 'Cluster A', region: 'HA Pair', normalMs: 20, alertMs: 100 }, 6),
    makeDevice({ id: 'AP2', type: 'access_point', role: 'Wi-Fi (side 2)', ip: '192.168.1.12', site: 'Zone 2', region: 'HA Pair', normalMs: 15, alertMs: 100 }, 7),
    makeDevice({ id: 'SRV2', type: 'server', role: 'Database server', ip: '192.168.1.22', site: 'Cluster B', region: 'HA Pair', normalMs: 20, alertMs: 100 }, 8),
  ],
  nodes: [
    { deviceId: 'Internet', tier: 'wan', position: { x: 430, y: 20 } },
    { deviceId: 'R1', tier: 'core', position: { x: 230, y: 175 } },
    { deviceId: 'R2', tier: 'core', position: { x: 630, y: 175 } },
    { deviceId: 'SW1', tier: 'distribution', position: { x: 230, y: 365 } },
    { deviceId: 'SW2', tier: 'distribution', position: { x: 630, y: 365 } },
    { deviceId: 'AP1', tier: 'edge', position: { x: 40, y: 555 } },
    { deviceId: 'SRV1', tier: 'edge', position: { x: 290, y: 555 } },
    { deviceId: 'AP2', tier: 'edge', position: { x: 560, y: 555 } },
    { deviceId: 'SRV2', tier: 'edge', position: { x: 810, y: 555 } },
  ],
  links: [
    makeLink({ id: 't3-lnk-1', from: 'Internet', to: 'R1', cable: 'WAN 100 Mbps', latencyMs: 10 }, 1),
    makeLink({ id: 't3-lnk-2', from: 'Internet', to: 'R2', cable: 'WAN 100 Mbps', latencyMs: 10 }, 2),
    makeLink({ id: 't3-lnk-3', from: 'R1', to: 'R2', cable: 'Ethernet 1 Gbps', latencyMs: 3 }, 3),
    makeLink({ id: 't3-lnk-4', from: 'R1', to: 'SW1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 4),
    makeLink({ id: 't3-lnk-5', from: 'R2', to: 'SW2', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 5),
    makeLink({ id: 't3-lnk-6', from: 'R1', to: 'SW2', cable: 'Ethernet 1 Gbps', isBackup: true, latencyMs: 6 }, 6),
    makeLink({ id: 't3-lnk-7', from: 'R2', to: 'SW1', cable: 'Ethernet 1 Gbps', isBackup: true, latencyMs: 6 }, 7),
    makeLink({ id: 't3-lnk-8', from: 'SW1', to: 'AP1', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 8),
    makeLink({ id: 't3-lnk-9', from: 'SW1', to: 'SRV1', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 9),
    makeLink({ id: 't3-lnk-10', from: 'SW2', to: 'AP2', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 10),
    makeLink({ id: 't3-lnk-11', from: 'SW2', to: 'SRV2', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 11),
  ],
  alerts: [
    {
      id: 'alt-t3-1',
      deviceId: 'R2',
      deviceName: 'R2',
      severity: 'info',
      status: 'active',
      title: 'HA Failover Mesh Armed',
      description: 'Cross-links R1↔SW2 and R2↔SW1 in hot standby. Taking R1 offline automatically fails over via R2.',
      metricValue: '2 Backup Links',
      createdAt: minsAgo(5),
      isSimulated: false,
    },
  ],
  events: [
    {
      id: 'evt-t3-1',
      deviceId: 'R1',
      deviceName: 'R1',
      category: 'system',
      severity: 'info',
      title: 'Redundant Topology Loaded (9 nodes / 11 links)',
      details: 'Active-standby cross-mesh verified between R1/R2 and SW1/SW2.',
      timestamp: minsAgo(5),
    },
  ],
}

// ============================================================================
// TOPOLOGY 4: MULTI-SITE WITH FIREWALLS (multi-sites + T4_MultiSite sheet)
// ============================================================================
const MULTISITE_SCENARIO: ScenarioDataset = {
  meta: {
    id: 'multisite',
    name: 'Topology 4: Multi-Site with Firewalls',
    shortName: 'T4 • Multi-Site',
    description:
      'HQ plus two branches, each with router, firewall, core and access switches.',
    deviceCount: 21,
    linkCount: 22,
    backupLinksCount: 1,
  },
  devices: [
    makeDevice({ id: 'Internet', type: 'cloud', role: 'External network', ip: '203.0.113.0/24', site: 'WAN Transit', region: 'Global WAN', normalMs: 4, alertMs: 60 }, 0),
    // HQ
    makeDevice({ id: 'R-HQ', type: 'router', role: 'Edge router', ip: '203.0.113.1', site: 'HQ Campus', region: 'HQ (10.0.0.0/24)', normalMs: 10, alertMs: 100 }, 1),
    makeDevice({ id: 'FW-HQ', type: 'firewall', role: 'Perimeter firewall', ip: '10.0.0.2', site: 'HQ Campus', region: 'HQ (10.0.0.0/24)', normalMs: 8, alertMs: 80 }, 2),
    makeDevice({ id: 'CORE-HQ1', type: 'switch', role: 'Core switch (L3)', ip: '10.0.0.3', site: 'HQ DC', region: 'HQ (10.0.0.0/24)', normalMs: 5, alertMs: 50 }, 3),
    makeDevice({ id: 'CORE-HQ2', type: 'switch', role: 'Core switch (L3, backup)', ip: '10.0.0.4', site: 'HQ DC', region: 'HQ (10.0.0.0/24)', normalMs: 5, alertMs: 50, utilPct: 12 }, 4),
    makeDevice({ id: 'ACC-HQ', type: 'switch', role: 'Access switch', ip: '10.0.0.5', site: 'HQ Floor 1', region: 'HQ (10.0.0.0/24)', normalMs: 5, alertMs: 50 }, 5),
    makeDevice({ id: 'AP-HQ', type: 'access_point', role: 'Wi-Fi', ip: '10.0.0.11', site: 'HQ Floor 1', region: 'HQ (10.0.0.0/24)', normalMs: 15, alertMs: 100 }, 6),
    makeDevice({ id: 'SRV-HQ', type: 'server', role: 'Application server', ip: '10.0.0.21', site: 'HQ DC', region: 'HQ (10.0.0.0/24)', normalMs: 20, alertMs: 100 }, 7),
    makeDevice({ id: 'PC-HQ', type: 'pc', role: 'Workstation', ip: '10.0.0.31', site: 'HQ Floor 1', region: 'HQ (10.0.0.0/24)', normalMs: 20, alertMs: 100 }, 8),
    // Branch 1
    makeDevice({ id: 'R-B1', type: 'router', role: 'Edge router', ip: '203.0.113.2', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 10, alertMs: 100 }, 9),
    makeDevice({ id: 'FW-B1', type: 'firewall', role: 'Perimeter firewall', ip: '10.0.1.2', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 8, alertMs: 80 }, 10),
    makeDevice({ id: 'CORE-B1', type: 'switch', role: 'Core switch (L3)', ip: '10.0.1.3', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 5, alertMs: 50 }, 11),
    makeDevice({ id: 'ACC-B1', type: 'switch', role: 'Access switch', ip: '10.0.1.5', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 5, alertMs: 50 }, 12),
    makeDevice({ id: 'AP-B1', type: 'access_point', role: 'Wi-Fi', ip: '10.0.1.11', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 15, alertMs: 100 }, 13),
    makeDevice({ id: 'PC-B1', type: 'pc', role: 'Workstation', ip: '10.0.1.31', site: 'Branch 1', region: 'Branch 1 (10.0.1.0/24)', normalMs: 20, alertMs: 100 }, 14),
    // Branch 2
    makeDevice({ id: 'R-B2', type: 'router', role: 'Edge router', ip: '203.0.113.3', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 10, alertMs: 100 }, 15),
    makeDevice({ id: 'FW-B2', type: 'firewall', role: 'Perimeter firewall', ip: '10.0.2.2', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 8, alertMs: 80 }, 16),
    makeDevice({ id: 'CORE-B2', type: 'switch', role: 'Core switch (L3)', ip: '10.0.2.3', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 5, alertMs: 50 }, 17),
    makeDevice({ id: 'ACC-B2', type: 'switch', role: 'Access switch', ip: '10.0.2.5', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 5, alertMs: 50 }, 18),
    makeDevice({ id: 'AP-B2', type: 'access_point', role: 'Wi-Fi', ip: '10.0.2.11', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 15, alertMs: 100 }, 19),
    makeDevice({ id: 'PC-B2', type: 'pc', role: 'Workstation', ip: '10.0.2.31', site: 'Branch 2', region: 'Branch 2 (10.0.2.0/24)', normalMs: 20, alertMs: 100 }, 20),
  ],
  nodes: [
    // WAN Cloud centered at top
    { deviceId: 'Internet', tier: 'wan', position: { x: 760, y: 15 } },

    // HQ Column (Left-Center)
    { deviceId: 'R-HQ', tier: 'core', position: { x: 250, y: 165 } },
    { deviceId: 'FW-HQ', tier: 'core', position: { x: 250, y: 315 } },
    { deviceId: 'CORE-HQ1', tier: 'distribution', position: { x: 115, y: 475 } },
    { deviceId: 'CORE-HQ2', tier: 'distribution', position: { x: 375, y: 475 } },
    { deviceId: 'SRV-HQ', tier: 'edge', position: { x: 10, y: 655 } },
    { deviceId: 'ACC-HQ', tier: 'access', position: { x: 255, y: 655 } },
    { deviceId: 'AP-HQ', tier: 'edge', position: { x: 135, y: 830 } },
    { deviceId: 'PC-HQ', tier: 'edge', position: { x: 375, y: 830 } },

    // Branch 1 Column (Center-Right)
    { deviceId: 'R-B1', tier: 'core', position: { x: 760, y: 165 } },
    { deviceId: 'FW-B1', tier: 'core', position: { x: 760, y: 315 } },
    { deviceId: 'CORE-B1', tier: 'distribution', position: { x: 760, y: 475 } },
    { deviceId: 'ACC-B1', tier: 'access', position: { x: 760, y: 655 } },
    { deviceId: 'AP-B1', tier: 'edge', position: { x: 645, y: 830 } },
    { deviceId: 'PC-B1', tier: 'edge', position: { x: 875, y: 830 } },

    // Branch 2 Column (Far Right)
    { deviceId: 'R-B2', tier: 'core', position: { x: 1250, y: 165 } },
    { deviceId: 'FW-B2', tier: 'core', position: { x: 1250, y: 315 } },
    { deviceId: 'CORE-B2', tier: 'distribution', position: { x: 1250, y: 475 } },
    { deviceId: 'ACC-B2', tier: 'access', position: { x: 1250, y: 655 } },
    { deviceId: 'AP-B2', tier: 'edge', position: { x: 1135, y: 830 } },
    { deviceId: 'PC-B2', tier: 'edge', position: { x: 1365, y: 830 } },
  ],
  links: [
    // HQ Links (1-10)
    makeLink({ id: 't4-lnk-1', from: 'Internet', to: 'R-HQ', cable: 'WAN 100 Mbps', latencyMs: 10 }, 1),
    makeLink({ id: 't4-lnk-2', from: 'R-HQ', to: 'FW-HQ', cable: 'Ethernet 1 Gbps', latencyMs: 8 }, 2),
    makeLink({ id: 't4-lnk-3', from: 'FW-HQ', to: 'CORE-HQ1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 3),
    makeLink({ id: 't4-lnk-4', from: 'FW-HQ', to: 'CORE-HQ2', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 4),
    makeLink({ id: 't4-lnk-5', from: 'CORE-HQ1', to: 'CORE-HQ2', cable: 'Ethernet 1 Gbps', latencyMs: 2 }, 5),
    makeLink({ id: 't4-lnk-6', from: 'CORE-HQ1', to: 'ACC-HQ', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 6),
    makeLink({ id: 't4-lnk-7', from: 'CORE-HQ2', to: 'ACC-HQ', cable: 'Ethernet 1 Gbps', isBackup: true, latencyMs: 6 }, 7),
    makeLink({ id: 't4-lnk-8', from: 'CORE-HQ1', to: 'SRV-HQ', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 8),
    makeLink({ id: 't4-lnk-9', from: 'ACC-HQ', to: 'AP-HQ', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 9),
    makeLink({ id: 't4-lnk-10', from: 'ACC-HQ', to: 'PC-HQ', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 10),

    // Branch 1 Links (11-16)
    makeLink({ id: 't4-lnk-11', from: 'Internet', to: 'R-B1', cable: 'WAN 100 Mbps', latencyMs: 10 }, 11),
    makeLink({ id: 't4-lnk-12', from: 'R-B1', to: 'FW-B1', cable: 'Ethernet 1 Gbps', latencyMs: 8 }, 12),
    makeLink({ id: 't4-lnk-13', from: 'FW-B1', to: 'CORE-B1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 13),
    makeLink({ id: 't4-lnk-14', from: 'CORE-B1', to: 'ACC-B1', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 14),
    makeLink({ id: 't4-lnk-15', from: 'ACC-B1', to: 'AP-B1', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 15),
    makeLink({ id: 't4-lnk-16', from: 'ACC-B1', to: 'PC-B1', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 16),

    // Branch 2 Links (17-22)
    makeLink({ id: 't4-lnk-17', from: 'Internet', to: 'R-B2', cable: 'WAN 100 Mbps', latencyMs: 10 }, 17),
    makeLink({ id: 't4-lnk-18', from: 'R-B2', to: 'FW-B2', cable: 'Ethernet 1 Gbps', latencyMs: 8 }, 18),
    makeLink({ id: 't4-lnk-19', from: 'FW-B2', to: 'CORE-B2', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 19),
    makeLink({ id: 't4-lnk-20', from: 'CORE-B2', to: 'ACC-B2', cable: 'Ethernet 1 Gbps', latencyMs: 5 }, 20),
    makeLink({ id: 't4-lnk-21', from: 'ACC-B2', to: 'AP-B2', cable: 'Ethernet 1 Gbps', latencyMs: 15 }, 21),
    makeLink({ id: 't4-lnk-22', from: 'ACC-B2', to: 'PC-B2', cable: 'Ethernet 1 Gbps', latencyMs: 20 }, 22),
  ],
  alerts: [
    {
      id: 'alt-t4-1',
      deviceId: 'CORE-HQ2',
      deviceName: 'CORE-HQ2',
      severity: 'info',
      status: 'active',
      title: 'HQ Core L3 Failover Armed',
      description:
        'ACC-HQ → CORE-HQ2 dashed backup link is on standby. If CORE-HQ1 fails, HQ access switches fail over automatically.',
      metricValue: 'Standby 1G',
      createdAt: minsAgo(6),
      isSimulated: false,
    },
    {
      id: 'alt-t4-2',
      deviceId: 'FW-B1',
      deviceName: 'FW-B1',
      severity: 'info',
      status: 'acknowledged',
      title: 'Branch 1 Perimeter Policy Synced',
      description: 'IPsec / perimeter firewall inspection rules verified across Branch 1 & Branch 2.',
      metricValue: '8 ms RTT',
      createdAt: minsAgo(22),
      acknowledgedAt: minsAgo(18),
      acknowledgedBy: 'NOC Lead',
      isSimulated: false,
    },
  ],
  events: [
    {
      id: 'evt-t4-1',
      deviceId: 'R-HQ',
      deviceName: 'R-HQ',
      category: 'system',
      severity: 'info',
      title: 'Multi-Site Topology Active (21 nodes / 22 links)',
      details: 'HQ (10.0.0.0/24), Branch 1 (10.0.1.0/24), and Branch 2 (10.0.2.0/24) connected via WAN 100 Mbps.',
      timestamp: minsAgo(6),
    },
    {
      id: 'evt-t4-2',
      deviceId: 'FW-HQ',
      deviceName: 'FW-HQ',
      category: 'system',
      severity: 'info',
      title: 'Perimeter Firewalls Online',
      details: 'FW-HQ, FW-B1, and FW-B2 passing telemetry at 8 ms nominal inspection latency.',
      timestamp: minsAgo(15),
    },
  ],
}

export const SCENARIOS: Record<TopologyScenarioId, ScenarioDataset> = {
  multisite: MULTISITE_SCENARIO,
  redundant: REDUNDANT_SCENARIO,
  tree: TREE_SCENARIO,
  star: STAR_SCENARIO,
}

export const SCENARIO_LIST: TopologyScenarioMeta[] = [
  MULTISITE_SCENARIO.meta,
  REDUNDANT_SCENARIO.meta,
  TREE_SCENARIO.meta,
  STAR_SCENARIO.meta,
]

export function generateInitialTelemetryHistory(pointsCount = 24): TelemetryPoint[] {
  const history: TelemetryPoint[] = []
  for (let i = pointsCount - 1; i >= 0; i--) {
    const ts = new Date(now - i * 15_000)
    const wave = Math.sin((pointsCount - i) * 0.45)
    const micro = Math.cos((pointsCount - i) * 0.9)
    const avgLatencyMs = Number((11.4 + wave * 1.8 + micro * 0.6).toFixed(1))
    const bandwidthMbps = Math.round(4200 + wave * 480 + micro * 190)
    const packetLossPct = Number(Math.max(0.01, 0.04 + wave * 0.02).toFixed(2))
    const availabilityPct = Number((99.92 + wave * 0.05).toFixed(2))
    const signalQualityPct = Number((97.8 + wave * 0.6).toFixed(1))
    const jitterMs = Number((1.3 + Math.abs(micro) * 0.4).toFixed(2))

    history.push({
      timestamp: ts.toISOString(),
      timeLabel: ts.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
      avgLatencyMs,
      bandwidthMbps,
      packetLossPct,
      availabilityPct,
      signalQualityPct,
      jitterMs,
    })
  }
  return history
}
