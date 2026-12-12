# SignalWatch — Telecom Network Monitoring & Fault Simulation Platform

**SignalWatch** is a modern Network Operations Center (NOC) dashboard and fault simulation workbench built with React 19, TypeScript, Tailwind CSS, Recharts, React Flow (`@xyflow/react`), and Framer Motion using the **Midnight Burgundy** visual system.

## Features

- **Network Overview**: Animated KPI counters (Total Devices, Online Devices, Active Alerts, Average Latency, Network Availability), composite radial Network Health Index, live Recharts performance graphs, and chronological event timeline.
- **Interactive Network Topology (`@xyflow/react`)**: 4-tier carrier topology (Core Gateways, Backbone Routers, Aggregation Switches, NOC Servers, and Edge Endpoints) with custom animated signal edges, glowing node status indicators, minimap, zoom/pan controls, and a slide-over Node Inspector with direct fault injection.
- **Live Monitoring**: Streaming latency, throughput, packet loss, and signal quality/SNR/jitter charts paired with a searchable, filterable, sortable device inventory table.
- **Fault Simulator**: Inject `offline`, `high_latency`, or `packet_loss` faults (or run preset chaos scenarios) with immediate propagation to topology links, KPIs, alerts, and event logs.
- **Alerts & Events**: Severity-tiered incident queue (`critical`, `warning`, `info`) with acknowledgement, resolution, filtering, and full event audit log.
- **Settings & Creators**: Configurable polling cadence, SLA alert thresholds, FastAPI environment profile viewer, and dedicated Creators showcase for **Oussama El Harti** and **Racha Achi**.

## Screenshots

### Network Overview Dashboard
![SignalWatch Overview Dashboard](dashboard.png)

### Interactive Network Topology
![SignalWatch Network Topology](topology.png)

### Fault Simulator
![SignalWatch Fault Simulator](fault.png)

## Quick Start (Frontend)

```bash
npm install
npm run dev
```

By default, SignalWatch runs in local mock mode (`VITE_USE_MOCK_DATA=true`) via `src/services/mockProvider.ts` so every chart, topology node, alert, and fault simulation works out of the box.

## Project Structure (Frontend)

```text
src/
├── config/env.ts                  # Typed environment configuration
├── context/NetworkContext.tsx     # Global live state, telemetry stream, and actions
├── data/mockNetworkData.ts        # Initial 14-node telecom dataset & links
├── services/
│   ├── api.ts                     # Centralized REST client + mock toggle
│   ├── mockProvider.ts            # Local telemetry & fault simulation engine
│   └── websocket.ts               # WebSocket / mock stream abstraction
├── types/network.ts               # Canonical TypeScript data contracts
├── components/
│   ├── common/                    # AnimatedNumber, StatusPill, DeviceIcon, ToastStack
│   ├── layout/                    # Sidebar, TopNavbar, AppShell
│   ├── overview/                  # NetworkHealthCard
│   ├── topology/                  # NetworkNode, SignalEdge, NodeInspectorPanel
│   └── ui/                        # Button, Badge, Card, Input, Switch, Skeleton
└── pages/                         # Overview, Topology, Monitoring, Simulator, Alerts, Settings, Creators
```

---

## Backend Integration Guide

This section defines the exact contract expected by the SignalWatch frontend (`src/services/api.ts`, `src/services/websocket.ts`, and `src/types/network.ts`) for the Python **FastAPI** backend.

### 1. Expected FastAPI Architecture

Keep the backend lightweight and pragmatic (achievable in 1–2 weeks):

- **Framework**: FastAPI + Uvicorn (ASGI) with Pydantic v2 models matching the JSON schemas below.
- **State / Storage**: In-memory state store (or SQLite/Redis if persistence across restarts is desired) holding managed devices, topology nodes/links, sliding-window telemetry history (`deque(maxlen=60)`), alerts, events, and settings.
- **Background Telemetry Loop**: An `asyncio` background task started on FastAPI lifespan startup that ticks every `pollingIntervalMs` (default `2500ms`), samples or simulates telemetry while respecting active injected faults, updates link states, and broadcasts `telemetry_update` frames over WebSocket.
- **Fault Simulation Service**: Mutates the target device state and connected links immediately, appends a new `NetworkAlert` and `NetworkEvent`, and returns `FaultSimulationResponse` while optionally broadcasting `alert_created` / `event_logged` over WebSocket.

### 2. Suggested Backend Project Structure

```text
signalwatch-backend/
├── app/
│   ├── main.py                # FastAPI app, CORS, lifespan telemetry task
│   ├── config.py              # Pydantic Settings (CORS origins, tick interval)
│   ├── models/
│   │   └── network.py         # Pydantic schemas matching src/types/network.ts
│   ├── services/
│   │   ├── network_store.py   # Devices, links, KPIs, alerts, events, settings
│   │   ├── telemetry_loop.py  # Async periodic sampler & WS broadcaster
│   │   └── fault_engine.py    # Fault injection & recovery logic
│   ├── routers/
│   │   ├── network.py         # /api/v1/network/snapshot, /devices, /topology
│   │   ├── metrics.py         # /api/v1/metrics/kpis, /metrics/history
│   │   ├── alerts.py          # /api/v1/alerts, /events
│   │   ├── simulator.py       # /api/v1/simulator/*
│   │   └── settings.py        # /api/v1/settings
│   └── ws/
│       └── telemetry.py       # /ws/telemetry WebSocket connection manager
├── requirements.txt
└── README.md
```

### 3. Environment Variables

Configure the frontend via `.env` (see `.env.example`):

| Variable | Default | Description |
|---|---|---|
| `VITE_USE_MOCK_DATA` | `true` | Set to `false` to route all REST and WebSocket traffic to FastAPI |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Base URL for FastAPI REST endpoints |
| `VITE_WS_URL` | `ws://localhost:8000/ws/telemetry` | WebSocket URL for live telemetry frames |
| `VITE_TELEMETRY_INTERVAL_MS` | `2500` | Default polling/broadcast cadence in milliseconds |

### 4. CORS Configuration

FastAPI must allow requests from the Vite dev server (and any deployed frontend origin):

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### 5. Required REST API Endpoints

All routes are prefixed with `/api/v1` (matching `VITE_API_BASE_URL`). Field names use **camelCase** JSON keys matching `src/types/network.ts`.

| Method | Path | Purpose | Response Type |
|---|---|---|---|
| `GET` | `/network/snapshot` | Initial full dashboard payload (includes active scenario) | `NetworkSnapshot` |
| `GET` | `/scenarios` | List available topology scenarios (`tree`, `star`, `redundant`, `multisite`) | `TopologyScenarioMeta[]` |
| `POST` | `/scenarios/{scenario_id}/activate` | Switch active topology scenario | `NetworkSnapshot` |
| `GET` | `/devices` | List all managed network devices | `NetworkDevice[]` |
| `GET` | `/topology` | Topology node positions and links | `NetworkTopology` |
| `GET` | `/metrics/kpis` | Current aggregated KPIs | `NetworkKPIs` |
| `GET` | `/metrics/history?limit=30` | Recent telemetry time-series points | `TelemetryPoint[]` |
| `GET` | `/alerts` | List alerts (active, acked, resolved) | `NetworkAlert[]` |
| `POST` | `/alerts/{alert_id}/acknowledge` | Acknowledge an active alert | `NetworkAlert` |
| `POST` | `/alerts/{alert_id}/resolve` | Mark an alert as resolved | `NetworkAlert` |
| `POST` | `/alerts/acknowledge-all` | Acknowledge all active alerts | `NetworkAlert[]` |
| `GET` | `/events?limit=50` | Recent network events | `NetworkEvent[]` |
| `POST` | `/simulator/faults` | Inject a simulated fault on a device | `FaultSimulationResponse` |
| `POST` | `/simulator/restore/{device_id}` | Restore a single device to normal | `{ device, event, resolvedAlertIds }` |
| `POST` | `/simulator/restore-all` | Restore all degraded/offline devices | `{ restoredCount, event }` |
| `GET` | `/settings` | Fetch NOC telemetry & threshold settings | `NetworkSettings` |
| `PUT` | `/settings` | Update partial/full settings | `NetworkSettings` |

### 6. Data Structures & Schemas

#### Device (`NetworkDevice`)

```json
{
  "id": "FW-HQ",
  "name": "FW-HQ",
  "hostname": "fw-hq.hq-campus.signalwatch.net",
  "type": "firewall",
  "role": "Perimeter firewall",
  "status": "online",
  "ipAddress": "10.0.0.2",
  "location": "HQ Campus",
  "region": "HQ (10.0.0.0/24)",
  "vendor": "Fortinet",
  "model": "FortiGate 200F",
  "firmware": "FortiOS 7.4.3",
  "normalLatencyMs": 8,
  "alertLatencyMs": 80,
  "latencyMs": 8.0,
  "packetLossPct": 0.04,
  "bandwidthGbps": 1,
  "bandwidthUtilizationPct": 48.0,
  "signalQualityPct": 98.6,
  "snrDb": 40.2,
  "jitterMs": 1.3,
  "cpuPct": 38,
  "memoryPct": 49,
  "uptimeSeconds": 1734000,
  "interfacesCount": 16,
  "lastSeen": "2026-12-10T15:00:00.000Z",
  "activeFault": null,
  "downstreamAffectedBy": null
}
```

- `type`: `"cloud" | "gateway" | "router" | "firewall" | "switch" | "access_point" | "server" | "pc" | "endpoint"`
- `status`: `"online" | "warning" | "offline"`

#### Topology (`NetworkTopology`)

```json
{
  "scenarioId": "multisite",
  "nodes": [
    {
      "deviceId": "FW-HQ",
      "tier": "core",
      "position": { "x": 250, "y": 315 }
    }
  ],
  "links": [
    {
      "id": "t4-lnk-7",
      "source": "CORE-HQ2",
      "target": "ACC-HQ",
      "sourceInterface": "Gi0/1/7",
      "targetInterface": "Gi0/2/7",
      "status": "healthy",
      "latencyMs": 6.0,
      "bandwidthGbps": 1,
      "utilizationPct": 2.0,
      "packetLossPct": 0.02,
      "linkType": "ethernet-1g",
      "cable": "Ethernet 1 Gbps",
      "isBackup": true,
      "failoverActive": false
    }
  ],
  "updatedAt": "2026-12-10T15:00:00.000Z"
}
```

- `link.status`: `"healthy" | "degraded" | "down"`

#### Metrics (`NetworkKPIs` & `TelemetryPoint`)

```json
{
  "totalDevices": 14,
  "onlineDevices": 13,
  "warningDevices": 1,
  "offlineDevices": 0,
  "activeAlerts": 2,
  "avgLatencyMs": 18.4,
  "packetLossPct": 0.16,
  "availabilityPct": 98.0,
  "healthScore": 93.4,
  "totalThroughputGbps": 196.2,
  "trends": {
    "latencyDeltaMs": -0.4,
    "availabilityDeltaPct": 0.05,
    "alertsDelta": 0,
    "throughputDeltaGbps": 1.8
  }
}
```

`TelemetryPoint`:

```json
{
  "timestamp": "2026-12-10T15:00:00.000Z",
  "timeLabel": "15:00:00",
  "avgLatencyMs": 18.4,
  "bandwidthMbps": 196200,
  "packetLossPct": 0.16,
  "availabilityPct": 98.0,
  "signalQualityPct": 95.6,
  "jitterMs": 2.1
}
```

#### Alerts & Events (`NetworkAlert` & `NetworkEvent`)

```json
{
  "id": "alt-1001",
  "deviceId": "ep-mw-03",
  "deviceName": "MW-Backhaul-09",
  "severity": "warning",
  "status": "active",
  "title": "Microwave Link Latency & Fade Warning",
  "description": "Atmospheric fade detected on Atlas Ridge relay link.",
  "metricValue": "68.4 ms / 1.45%",
  "createdAt": "2026-12-10T14:54:00.000Z",
  "isSimulated": false
}
```

- `severity`: `"critical" | "warning" | "info"`
- `status`: `"active" | "acknowledged" | "resolved"`

`NetworkEvent`:

```json
{
  "id": "evt-5001",
  "deviceId": "ep-mw-03",
  "deviceName": "MW-Backhaul-09",
  "category": "latency_spike",
  "severity": "warning",
  "title": "Elevated RTT on Atlas Ridge Microwave Hop",
  "details": "Latency climbed from 26 ms baseline to 68.4 ms.",
  "timestamp": "2026-12-10T14:54:00.000Z"
}
```

- `category`: `"disconnection" | "latency_spike" | "packet_loss" | "recovery" | "fault_simulation" | "failover" | "system"`

### 7. Fault Simulation Operations

**Request (`POST /api/v1/simulator/faults`)**:

```json
{
  "deviceId": "rtr-edge-02",
  "faultType": "high_latency",
  "latencyMs": 185,
  "packetLossPct": 14,
  "reason": "BGP congestion test"
}
```

- `faultType`: `"offline" | "high_latency" | "packet_loss"`
- `latencyMs` is used when `faultType == "high_latency"`; `packetLossPct` when `faultType == "packet_loss"`.

**Response (`200 OK`)**:

```json
{
  "device": { "...updated NetworkDevice..." },
  "alert": { "...created NetworkAlert..." },
  "event": { "...created NetworkEvent..." },
  "affectedLinkIds": ["lnk-gw1-rtr2", "lnk-gw2-rtr2", "lnk-rtr2-sw2"]
}
```

**Acknowledge Alert (`POST /api/v1/alerts/{alert_id}/acknowledge`)** accepts `{ "acknowledgedBy": "NOC Lead" }` (optional) and returns the updated `NetworkAlert`.

### 8. WebSocket Connection & Message Formats

Connects to `VITE_WS_URL` (`ws://localhost:8000/ws/telemetry`). The frontend auto-reconnects every 3 seconds if disconnected.

Every frame is JSON with `{ "type": string, "payload": object }`:

- `telemetry_update`:
  ```json
  {
    "type": "telemetry_update",
    "payload": {
      "kpis": { "...NetworkKPIs..." },
      "telemetryPoint": { "...TelemetryPoint..." },
      "devices": ["...NetworkDevice[]..."],
      "links": ["...NetworkLink[]..."]
    }
  }
  ```
- `alert_created` / `alert_updated`: `{ "type": "alert_created", "payload": { "...NetworkAlert..." } }`
- `device_updated`: `{ "type": "device_updated", "payload": { "...NetworkDevice..." } }`
- `event_logged`: `{ "type": "event_logged", "payload": { "...NetworkEvent..." } }`

### 9. Expected Error Responses

Return structured JSON errors for 4xx/5xx responses so `httpRequest` in `src/services/api.ts` surfaces clear NOC toast/banner messages:

```json
{
  "error": {
    "code": "DEVICE_NOT_FOUND",
    "message": "Device 'rtr-edge-99' was not found in the managed inventory.",
    "details": { "deviceId": "rtr-edge-99" }
  },
  "timestamp": "2026-12-10T15:00:00.000Z"
}
```

### 10. How the Frontend Connects to the Backend

1. Update `.env` in the frontend root:
   ```env
   VITE_USE_MOCK_DATA=false
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   VITE_WS_URL=ws://localhost:8000/ws/telemetry
   ```
2. Start the FastAPI server on port `8000` (`uvicorn app.main:app --reload`).
3. Start the frontend (`npm run dev`). `NetworkContext` immediately loads `/network/snapshot` and `/settings` via REST, then opens `TelemetryStreamClient` (`src/services/websocket.ts`) to receive live WebSocket frames.

---

## Creators

<table>
  <tr>
    <td align="center" width="160">
      <img src="public/creators/oussama.png" alt="Oussama El Harti" width="110" height="110" style="border-radius: 12px;" />
    </td>
    <td>
      <strong>Oussama El Harti</strong><br/>
      <em>Cybersecurity Engineering &amp; Full-Stack Development</em><br/>
      <a href="https://www.linkedin.com/in/oussama-el-harti-b65682249/">LinkedIn Profile</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="160">
      <img src="public/creators/racha.png" alt="Racha Achi" width="110" height="110" style="border-radius: 12px;" />
    </td>
    <td>
      <strong>Racha Achi</strong><br/>
      <em>Telecommunications Engineering &amp; Network Systems</em><br/>
      <a href="https://www.linkedin.com/in/racha-achi-794023320/">LinkedIn Profile</a>
    </td>
  </tr>
</table>
