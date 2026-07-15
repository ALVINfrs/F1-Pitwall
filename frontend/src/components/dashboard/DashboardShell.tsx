import { useParams } from 'react-router-dom'
import { useTelemetryWS } from '../../hooks/useTelemetryWS'
import { Leaderboard } from './Leaderboard'
import { RaceControlPanel } from './RaceControlPanel'
import { TelemetryCharts } from './TelemetryCharts'
import { CircuitMap } from './CircuitMap'
import { RadioPanel } from './RadioPanel'

export default function DashboardShell() {
  const { id } = useParams<{ id: string }>()
  
  // Connect to WS using the race ID (sessionKey)
  useTelemetryWS(id || 'latest')

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar (Minimal) */}
      <div className="w-16 border-r border-border bg-card flex flex-col items-center py-4 space-y-8">
        <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center font-bold text-white shadow-red-500/20 shadow-lg">
          F1
        </div>
      </div>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6 overflow-y-auto">
        <header className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Race Dashboard</h1>
            <p className="text-muted-foreground">Session: {id}</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column - Map & Charts */}
          <div className="lg:col-span-2 space-y-6">
            <RaceControlPanel />
            <div className="h-[400px]">
              <CircuitMap />
            </div>
            <div className="h-[300px]">
              <TelemetryCharts />
            </div>
          </div>
          
          {/* Right Column - Leaderboard & Radio */}
          <div className="lg:col-span-1 space-y-6 flex flex-col">
            <div className="h-[400px]">
              <Leaderboard />
            </div>
            <div className="h-[324px]">
              <RadioPanel raceId={id || 'latest'} />
            </div>
          </div>
          
        </div>
      </div>
    </div>
  )
}
