<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use App\Models\Race;
use Database\Seeders\ExpertRuleSeeder;

class PitStopExpertSystemTest extends TestCase
{
    use RefreshDatabase;

    public function test_expert_system_returns_high_band_when_multiple_rules_fire()
    {
        $this->seed(ExpertRuleSeeder::class);
        
        $race = Race::create([
            'year' => 2026,
            'round' => 1,
            'name' => 'Bahrain Grand Prix',
            'location' => 'Sakhir',
            'circuit_short_name' => 'BAH',
            'date_start' => now(),
            'date_end' => now()->addHours(2),
        ]);

        // Simulating telemetry that triggers R1 (tire degradation) and R3 (safety car)
        // R1 CF = 0.85, R3 CF = 0.95
        // Combined CF = 0.85 + 0.95 * (1 - 0.85) = 0.85 + 0.1425 = 0.9925 (> 0.8 -> HIGH)
        
        $telemetry = [
            'lap_time_trend' => 2.0, // > 1.5 triggers R1
            'track_status' => 'SC',   // 'SC' triggers R3
        ];

        $response = $this->postJson("/api/races/{$race->id}/analyze", [
            'driver_number' => 1,
            'lap_number' => 25,
            'telemetry' => $telemetry
        ]);

        $response->assertStatus(200);
        
        $response->assertJsonPath('data.band', 'high');
        $response->assertJsonPath('data.fired_rules_json', '["R1","R3"]');
    }
}
