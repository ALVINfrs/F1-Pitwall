import { useEffect, useRef } from 'react'
import { useTelemetryStore } from '../store/telemetryStore'

export function useTelemetryWS(sessionKey: string) {
  const wsRef = useRef<WebSocket | null>(null)
  const updateDriver = useTelemetryStore(state => state.updateDriver)
  const updateTrackStatus = useTelemetryStore(state => state.updateTrackStatus)
  const updateWeather = useTelemetryStore(state => state.updateWeather)

  useEffect(() => {
    if (!sessionKey) return

    const wsUrl = `ws://127.0.0.1:8765`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log(`Connected to Telemetry WS: ${sessionKey}`)
      ws.send(JSON.stringify({
        action: "subscribe",
        channels: ["telemetry.drivers", "leaderboard", "race_control", "telemetry.weather"]
      }))
    }

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        
        if (payload.event === 'telemetry.drivers' && Array.isArray(payload.payload)) {
          payload.payload.forEach((drv: any) => {
            if (drv.driver_code) {
              updateDriver(drv.driver_code, {
                speed: drv.speed,
                lap_time: drv.current_lap_time,
                gear: drv.gear,
                x: drv.position?.x || 0,
                y: drv.position?.y || 0
              })
            }
          })
        } else if (payload.event === 'leaderboard' && payload.payload?.drivers) {
          payload.payload.drivers.forEach((drv: any) => {
            if (drv.driver_code) {
              updateDriver(drv.driver_code, {
                position: drv.position
              })
            }
          })
        } else if (payload.event === 'race_control' && payload.payload) {
          if (payload.payload.flag) {
            updateTrackStatus(payload.payload.flag)
          }
        } else if (payload.event === 'telemetry.weather' && payload.payload) {
          updateWeather({
            air_temp: payload.payload.AirTemp || 25,
            track_temp: payload.payload.TrackTemp || 35,
            rainfall: payload.payload.Rainfall > 0
          })
        }
      } catch (err) {
        console.error("WS parsing error:", err)
      }
    }

    ws.onclose = () => {
      console.log('WS Disconnected')
    }

    return () => {
      ws.close()
    }
  }, [sessionKey, updateDriver, updateTrackStatus, updateWeather])

  return wsRef.current
}
