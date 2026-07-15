import { useState, useEffect, useRef } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'

interface RadioLog {
  id?: number
  race_id?: number
  driver_number: int
  type?: string
  message_text?: string
  audio_path?: string
  source?: string
  lap_number?: number
  occurred_at?: string
  // For openf1 data
  date?: string
  recording_url?: string
}

export function RadioPanel({ raceId }: { raceId: string }) {
  const [activeTab, setActiveTab] = useState<'ai' | 'archive'>('ai')
  const [aiLogs, setAiLogs] = useState<RadioLog[]>([])
  const [archiveLogs, setArchiveLogs] = useState<RadioLog[]>([])
  const audioRef = useRef<HTMLAudioElement | null>(null)
  
  useEffect(() => {
    // Fetch initial AI logs
    fetch(`http://127.0.0.1:8000/api/races/${raceId}/radio-ai`)
      .then(res => res.json())
      .then(data => setAiLogs(data))
      .catch(err => console.error(err))
      
    // Fetch archive logs
    fetch(`http://127.0.0.1:8000/api/races/${raceId}/radio-archive`)
      .then(res => res.json())
      .then(data => setArchiveLogs(data))
      .catch(err => console.error(err))
      
    // TODO: Setup Laravel Echo for real-time AI radio events
    // window.Echo.channel(`radio.${raceId}`).listen('RadioMessageReady', (e: any) => {
    //   setAiLogs(prev => [e.radioLog, ...prev])
    // })
  }, [raceId])

  const playAudio = (url: string) => {
    if (audioRef.current) {
      audioRef.current.src = url
      audioRef.current.play()
    }
  }

  const logs = activeTab === 'ai' ? aiLogs : archiveLogs

  return (
    <Card className="h-full flex flex-col border-border/50 shadow-md">
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            Team Radio
          </CardTitle>
          <div className="flex gap-2">
            <Button 
              variant={activeTab === 'ai' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setActiveTab('ai')}
              className={activeTab === 'ai' ? 'bg-blue-600 hover:bg-blue-700 text-white' : ''}
            >
              AI Engine
            </Button>
            <Button 
              variant={activeTab === 'archive' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setActiveTab('archive')}
              className={activeTab === 'archive' ? 'bg-orange-600 hover:bg-orange-700 text-white' : ''}
            >
              OpenF1 Archive
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden relative">
        <div className="absolute inset-0 overflow-y-auto p-4 space-y-4">
          {logs.length === 0 && (
            <div className="text-center text-muted-foreground p-8">
              No radio messages found.
            </div>
          )}
          
          {logs.map((log, i) => (
            <div key={log.id || i} className="p-4 rounded-lg bg-card/50 border border-border/50 hover:bg-card/80 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="flex gap-2 items-center">
                  <Badge variant="outline" className={activeTab === 'ai' ? 'text-blue-500 border-blue-500/20' : 'text-orange-500 border-orange-500/20'}>
                    Car {log.driver_number}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Lap {log.lap_number || '?'}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(log.occurred_at || log.date || '').toLocaleTimeString()}
                </span>
              </div>
              
              <div className="text-sm font-medium leading-relaxed mb-3">
                {activeTab === 'ai' ? (
                  log.message_text
                ) : (
                  <span className="italic text-muted-foreground">Audio message from driver/engineer...</span>
                )}
              </div>
              
              {(log.audio_path || log.recording_url) && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="w-full flex justify-center gap-2"
                  onClick={() => playAudio(log.audio_path || log.recording_url!)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
                  Play Audio
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
      <audio ref={audioRef} className="hidden" />
    </Card>
  )
}
