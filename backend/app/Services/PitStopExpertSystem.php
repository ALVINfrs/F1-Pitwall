<?php

namespace App\Services;

use App\Models\ExpertRule;
use App\Models\AnalysisLog;
use App\Jobs\GenerateAIRadio;

class PitStopExpertSystem
{
    /**
     * Analyze telemetry data and determine pit stop recommendation using Forward Chaining and Certainty Factors.
     *
     * @param int $raceId
     * @param int $driverNumber
     * @param int $lapNumber
     * @param array $telemetryData
     * @return AnalysisLog
     */
    public function analyze(int $raceId, int $driverNumber, int $lapNumber, array $telemetryData): AnalysisLog
    {
        $rules = ExpertRule::where('is_active', true)->get();
        $firedRules = [];
        $combinedCF = 0.0;

        foreach ($rules as $rule) {
            $condition = json_decode($rule->condition_json, true);
            
            if ($this->evaluateCondition($condition, $telemetryData)) {
                $firedRules[] = $rule->code;
                $cf = (float) $rule->certainty_factor;
                
                // Combine CF using MYCIN formula: CF_combine = CF1 + CF2 * (1 - CF1)
                $combinedCF = $combinedCF + $cf * (1.0 - $combinedCF);
            }
        }

        // Determine band
        if ($combinedCF > 0.8) {
            $band = 'high';
            $recommendation = 'PIT NOW';
        } elseif ($combinedCF >= 0.5) {
            $band = 'moderate';
            $recommendation = 'PREPARE PIT STOP';
        } else {
            $band = 'low';
            $recommendation = 'STAY OUT';
        }

        // Generate context based on fired rules for recommendation text
        if (!empty($firedRules)) {
            $recommendation .= ' (Triggered by: ' . implode(', ', $firedRules) . ')';
        } else {
            $recommendation .= ' (Optimal conditions)';
        }

        // Save analysis to DB
        $log = AnalysisLog::create([
            'race_id' => $raceId,
            'driver_number' => $driverNumber,
            'lap_number' => $lapNumber,
            'certainty_factor' => $combinedCF,
            'band' => $band,
            'fired_rules_json' => json_encode($firedRules),
            'recommendation_text' => $recommendation,
        ]);

        if ($band === 'high') {
            GenerateAIRadio::dispatch($log);
        }

        return $log;
    }

    /**
     * Evaluates a rule condition against current telemetry snapshot.
     */
    private function evaluateCondition(array $condition, array $telemetryData): bool
    {
        $metric = $condition['metric'] ?? null;
        $operator = $condition['operator'] ?? null;
        $value = $condition['value'] ?? null;

        if (!$metric || !$operator || !array_key_exists($metric, $telemetryData)) {
            return false;
        }

        $telemetryValue = $telemetryData[$metric];

        // Resolve dynamic values from telemetry if needed (e.g. value = "expected_lifespan * 0.8")
        $compareValue = $this->resolveDynamicValue($value, $telemetryData);

        switch ($operator) {
            case '>':
                return $telemetryValue > $compareValue;
            case '>=':
                return $telemetryValue >= $compareValue;
            case '<':
                return $telemetryValue < $compareValue;
            case '<=':
                return $telemetryValue <= $compareValue;
            case '==':
                return $telemetryValue == $compareValue;
            case '!=':
                return $telemetryValue != $compareValue;
            case 'in':
                return is_array($compareValue) && in_array($telemetryValue, $compareValue);
            default:
                return false;
        }
    }

    /**
     * Resolves value if it's a dynamic reference. For simple MVP, we handle basic mapping.
     */
    private function resolveDynamicValue($value, array $telemetryData)
    {
        if (is_string($value)) {
            // Example basic mapping logic for PRD rules
            if ($value === 'expected_lifespan * 0.8') {
                return ($telemetryData['expected_lifespan'] ?? 0) * 0.8;
            }
            if ($value === 'pit_loss_time') {
                return $telemetryData['pit_loss_time'] ?? 0;
            }
            if ($value === 'personal_best + 2.0') {
                return ($telemetryData['personal_best'] ?? 0) + 2.0;
            }
        }

        return $value;
    }
}
