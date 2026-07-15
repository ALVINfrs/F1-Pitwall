import { useEffect, useRef } from 'react'
import { useTelemetryStore } from '../../store/telemetryStore'
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Map } from 'lucide-react'

export function CircuitMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drivers = useTelemetryStore((state) => state.drivers)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number

    const render = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Draw a dummy track outline for context
      ctx.strokeStyle = '#333'
      ctx.lineWidth = 15
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      
      ctx.beginPath()
      // A simple generic shape resembling a track
      ctx.moveTo(100, 100)
      ctx.bezierCurveTo(400, 50, 600, 200, 500, 300)
      ctx.bezierCurveTo(400, 400, 200, 350, 100, 250)
      ctx.closePath()
      ctx.stroke()

      // Draw drivers
      // In a real scenario, X and Y from telemetry would be mapped to canvas coordinates
      Object.values(drivers).forEach(driver => {
        // Dummy mapping for MVP (assuming X/Y is roughly 0-10000 in openf1)
        // Here we just make them orbit if we have no real data, or use mapped X/Y if available
        let mappedX = 300
        let mappedY = 200
        
        if (driver.x && driver.y) {
           mappedX = (driver.x / 10000) * canvas.width
           mappedY = (driver.y / 10000) * canvas.height
        }

        ctx.fillStyle = '#10b981' // Generic color for now, could be team color
        ctx.beginPath()
        ctx.arc(mappedX, mappedY, 6, 0, Math.PI * 2)
        ctx.fill()
        
        ctx.fillStyle = '#fff'
        ctx.font = '10px Inter, sans-serif'
        ctx.fillText(driver.driver_code, mappedX + 10, mappedY + 4)
      })

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => cancelAnimationFrame(animationFrameId)
  }, [drivers])

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Map className="w-4 h-4" />
          Live Track Map
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-[300px] p-0 relative bg-zinc-950/50 overflow-hidden">
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={400} 
          className="w-full h-full object-contain absolute inset-0"
        />
      </CardContent>
    </Card>
  )
}
