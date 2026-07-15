<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\PitStopExpertSystem;
use Illuminate\Http\JsonResponse;

class RaceAnalysisController extends Controller
{
    protected PitStopExpertSystem $expertSystem;

    public function __construct(PitStopExpertSystem $expertSystem)
    {
        $this->expertSystem = $expertSystem;
    }

    /**
     * Analyze current telemetry for a driver and return recommendation.
     * POST /api/races/{id}/analyze
     */
    public function analyze(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'driver_number' => 'required|integer',
            'lap_number' => 'required|integer',
            'telemetry' => 'required|array',
        ]);

        $log = $this->expertSystem->analyze(
            $id,
            $validated['driver_number'],
            $validated['lap_number'],
            $validated['telemetry']
        );

        return response()->json([
            'success' => true,
            'data' => $log
        ]);
    }
}
