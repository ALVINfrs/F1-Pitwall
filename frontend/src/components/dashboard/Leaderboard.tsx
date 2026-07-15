import { useTelemetryStore } from '../../store/telemetryStore'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table"
import { Badge } from "../ui/badge"

export function Leaderboard() {
  const driversMap = useTelemetryStore((state) => state.drivers)
  const drivers = Object.values(driversMap)
  
  // Sort by position
  const sortedDrivers = [...drivers].sort((a, b) => a.position - b.position)

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow">
      <div className="flex flex-col space-y-1.5 p-6">
        <h3 className="font-semibold leading-none tracking-tight">Leaderboard</h3>
      </div>
      <div className="p-6 pt-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">Pos</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead className="text-right">Lap Time</TableHead>
              <TableHead className="text-right">Tire Age</TableHead>
              <TableHead className="text-right">Speed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedDrivers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  Waiting for telemetry...
                </TableCell>
              </TableRow>
            ) : (
              sortedDrivers.map((driver) => (
                <TableRow key={driver.driver_code}>
                  <TableCell className="font-medium">{driver.position}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="w-10 justify-center">{driver.driver_code}</Badge>
                      <span className="font-bold">{driver.name_acronym}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {driver.lap_time > 0 ? driver.lap_time.toFixed(3) : '---'}
                  </TableCell>
                  <TableCell className="text-right">{driver.tire_age} L</TableCell>
                  <TableCell className="text-right text-emerald-500 font-mono">
                    {driver.speed} km/h
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
