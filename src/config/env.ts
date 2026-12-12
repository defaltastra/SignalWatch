export const env = {
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1',
  wsUrl: (import.meta.env.VITE_WS_URL as string | undefined) || 'ws://localhost:8000/ws/telemetry',
  telemetryIntervalMs: Number(import.meta.env.VITE_TELEMETRY_INTERVAL_MS) || 2500,
} as const
