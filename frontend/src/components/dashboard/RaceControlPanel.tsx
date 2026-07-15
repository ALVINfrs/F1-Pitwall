import { useTelemetryStore } from '../../store/telemetryStore'
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { motion, AnimatePresence } from "framer-motion"
import { CloudRain, Sun, Thermometer, FlagTriangleRight } from "lucide-react"

export function RaceControlPanel() {
  const trackStatus = useTelemetryStore(state => state.trackStatus)
  const weather = useTelemetryStore(state => state.weather)

  // Derive flag color from track status
  const getFlagColor = (status: string) => {
    switch (status) {
      case 'SC':
      case 'VSC':
      case 'YELLOW':
        return 'bg-yellow-500 text-yellow-950'
      case 'RED':
        return 'bg-red-500 text-white'
      case 'GREEN':
      default:
        return 'bg-emerald-500 text-emerald-950'
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Weather Panel */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            {weather.rainfall ? <CloudRain className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-yellow-400" />}
            Weather Info
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-zinc-400" />
              <div className="flex flex-col">
                <span className="text-2xl font-bold">{weather.air_temp}°C</span>
                <span className="text-xs text-muted-foreground">Air Temp</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1 h-8 bg-zinc-800 rounded-full"></div>
              <div className="flex flex-col">
                <span className="text-2xl font-bold">{weather.track_temp}°C</span>
                <span className="text-xs text-muted-foreground">Track Temp</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Race Control Panel */}
      <Card className="overflow-hidden relative">
        <CardHeader className="pb-2 relative z-10">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <FlagTriangleRight className="w-4 h-4" />
            Race Control
          </CardTitle>
        </CardHeader>
        <CardContent className="relative z-10 flex h-[72px] items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={trackStatus}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className={`px-6 py-2 rounded-full font-bold tracking-widest uppercase text-xl shadow-lg ${getFlagColor(trackStatus)}`}
            >
              {trackStatus}
            </motion.div>
          </AnimatePresence>
        </CardContent>
        {/* Animated background glow based on track status */}
        <AnimatePresence>
          {trackStatus !== 'GREEN' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.15 }}
              exit={{ opacity: 0 }}
              className={`absolute inset-0 ${getFlagColor(trackStatus)}`}
            />
          )}
        </AnimatePresence>
      </Card>
    </div>
  )
}
