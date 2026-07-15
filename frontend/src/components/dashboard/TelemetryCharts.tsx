import { useTelemetryStore } from '../../store/telemetryStore'
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Activity } from 'lucide-react'

// Simple mock history wrapper just for MVP display
// In a real app, this history would be kept in Zustand or fetched from backend
export function TelemetryCharts() {
  const drivers = useTelemetryStore((state) => state.drivers)
  
  // We'll just chart the first available driver for the MVP layout demonstration
  const firstDriverNumber = Object.keys(drivers)[0]
  const targetDriver = firstDriverNumber ? drivers[Number(firstDriverNumber)] : null
  
  // Generate some synthetic trailing data based on current speed just so the chart isn't empty
  const mockHistoryData = Array.from({ length: 20 }).map((_, i) => ({
    time: i,
    speed: targetDriver ? Math.max(0, targetDriver.speed - (Math.random() * 20 - 10)) : 0,
    gear: targetDriver ? targetDriver.gear : 0
  }))

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Live Telemetry (Speed km/h) - {targetDriver ? targetDriver.name_acronym : 'Waiting...'}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mockHistoryData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
            <XAxis dataKey="time" hide />
            <YAxis domain={[0, 350]} stroke="#666" fontSize={12} tickCount={5} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }}
              itemStyle={{ color: '#10b981' }}
              labelStyle={{ display: 'none' }}
            />
            <Line 
              type="monotone" 
              dataKey="speed" 
              stroke="#10b981" 
              strokeWidth={3}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
