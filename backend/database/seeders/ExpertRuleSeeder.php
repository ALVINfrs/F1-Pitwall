<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ExpertRuleSeeder extends Seeder
{
    public function run(): void
    {
        $rules = [
            [
                'code' => 'R1',
                'name' => 'Tire Degradation High',
                'description' => 'Tire degradation is high based on recent lap times.',
                'condition_json' => json_encode(['metric' => 'lap_time_trend', 'operator' => '>', 'value' => 1.5]),
                'certainty_factor' => 0.85,
                'category' => 'Tire Management',
                'source_reference' => 'Telemetry',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R2',
                'name' => 'Pit Window Open',
                'description' => 'Driver is within the optimal pit window for this compound.',
                'condition_json' => json_encode(['metric' => 'laps_on_compound', 'operator' => '>=', 'value' => 'expected_lifespan * 0.8']),
                'certainty_factor' => 0.90,
                'category' => 'Strategy',
                'source_reference' => 'Strategy Model',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R3',
                'name' => 'Safety Car Deployed',
                'description' => 'Safety car or VSC deployed, consider pitting.',
                'condition_json' => json_encode(['metric' => 'track_status', 'operator' => 'in', 'value' => ['SC', 'VSC']]),
                'certainty_factor' => 0.95,
                'category' => 'Race Control',
                'source_reference' => 'Race Control',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R4',
                'name' => 'Weather Change (Rain)',
                'description' => 'Rain expected in the next 5 minutes.',
                'condition_json' => json_encode(['metric' => 'weather_forecast', 'operator' => '==', 'value' => 'rain']),
                'certainty_factor' => 0.80,
                'category' => 'Weather',
                'source_reference' => 'Weather API',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R5',
                'name' => 'Undercut Vulnerability',
                'description' => 'Car behind is attempting an undercut.',
                'condition_json' => json_encode(['metric' => 'gap_to_behind', 'operator' => '<', 'value' => 'pit_loss_time']),
                'certainty_factor' => 0.75,
                'category' => 'Strategy',
                'source_reference' => 'Timing Data',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R6',
                'name' => 'Pace Drop-off',
                'description' => 'Significant pace drop-off compared to own best sectors.',
                'condition_json' => json_encode(['metric' => 'rolling_lap_time_avg', 'operator' => '>', 'value' => 'personal_best + 2.0']),
                'certainty_factor' => 0.70,
                'category' => 'Performance',
                'source_reference' => 'Telemetry',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'code' => 'R7',
                'name' => 'Sector 3 Traffic',
                'description' => 'Heavy traffic ahead in Sector 3.',
                'condition_json' => json_encode(['metric' => 'cars_ahead_s3', 'operator' => '>', 'value' => 3]),
                'certainty_factor' => 0.60,
                'category' => 'Track Position',
                'source_reference' => 'Timing Data',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        DB::table('expert_rules')->insert($rules);
    }
}
