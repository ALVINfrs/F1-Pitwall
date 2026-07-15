import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';

interface RaceEvent {
  RoundNumber: number;
  Country: string;
  Location: string;
  OfficialEventName: string;
  EventDate: string;
  EventName: string;
  Session5Date: string; // Race date
}

export function SchedulePage() {
  const [races, setRaces] = useState<RaceEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // For now, mock the schedule or fetch from data-service via proxy
    // In a real app this would hit the backend /races endpoint
    // For MVP, we'll just mock 3 races
    setTimeout(() => {
      setRaces([
        {
          RoundNumber: 1,
          Country: "Bahrain",
          Location: "Sakhir",
          OfficialEventName: "FORMULA 1 GULF AIR BAHRAIN GRAND PRIX 2024",
          EventDate: "2024-03-02",
          EventName: "Bahrain Grand Prix",
          Session5Date: "2024-03-02T15:00:00Z"
        },
        {
          RoundNumber: 2,
          Country: "Saudi Arabia",
          Location: "Jeddah",
          OfficialEventName: "FORMULA 1 STC SAUDI ARABIAN GRAND PRIX 2024",
          EventDate: "2024-03-09",
          EventName: "Saudi Arabian Grand Prix",
          Session5Date: "2024-03-09T17:00:00Z"
        },
        {
          RoundNumber: 3,
          Country: "Australia",
          Location: "Melbourne",
          OfficialEventName: "FORMULA 1 ROLEX AUSTRALIAN GRAND PRIX 2024",
          EventDate: "2024-03-24",
          EventName: "Australian Grand Prix",
          Session5Date: "2024-03-24T04:00:00Z"
        }
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Race Calendar</h1>
        <p className="text-muted-foreground mt-2">Select a session to view its telemetry dashboard.</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-24 bg-muted/50 rounded-t-lg" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {races.map((race) => (
            <Card key={race.RoundNumber} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">Round {race.RoundNumber}</Badge>
                    <span className="text-sm text-muted-foreground font-medium">{race.Country}</span>
                  </div>
                  <h3 className="text-xl font-bold">{race.EventName}</h3>
                  <p className="text-sm text-muted-foreground">{race.Location}</p>
                </div>
                
                <div className="text-left md:text-right">
                  <p className="text-sm font-mono mb-3">{new Date(race.Session5Date).toLocaleDateString()}</p>
                  <Link to={`/race/${race.RoundNumber}`}>
                    <Button variant="default" className="bg-red-600 hover:bg-red-700 text-white">
                      Open Dashboard
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
