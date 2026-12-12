import { Preloader } from '@/components/common/Preloader'
import { AppShell } from '@/components/layout/AppShell'
import { NetworkProvider, useNetwork } from '@/context/NetworkContext'
import { AlertsPage } from '@/pages/AlertsPage'
import { CreatorsPage } from '@/pages/CreatorsPage'
import { FaultSimulatorPage } from '@/pages/FaultSimulatorPage'
import { MonitoringPage } from '@/pages/MonitoringPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TopologyPage } from '@/pages/TopologyPage'

function PageRouter() {
  const { activePage } = useNetwork()

  switch (activePage) {
    case 'overview':
      return <OverviewPage />
    case 'topology':
      return <TopologyPage />
    case 'monitoring':
      return <MonitoringPage />
    case 'simulator':
      return <FaultSimulatorPage />
    case 'alerts':
      return <AlertsPage />
    case 'settings':
      return <SettingsPage />
    case 'creators':
      return <CreatorsPage />
    default:
      return <OverviewPage />
  }
}

function SignalWatchRoot() {
  const { isLoading } = useNetwork()
  return (
    <>
      <Preloader isDataLoading={isLoading} />
      <AppShell>
        <PageRouter />
      </AppShell>
    </>
  )
}

export function App() {
  return (
    <NetworkProvider>
      <SignalWatchRoot />
    </NetworkProvider>
  )
}

export default App
