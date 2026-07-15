<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\RadioLog;
use Illuminate\Support\Facades\Http;

class RadioController extends Controller
{
    public function getAIRadio(Request $request, $id)
    {
        $logs = RadioLog::where('race_id', $id)
            ->where('type', 'ai_generated')
            ->orderBy('occurred_at', 'desc')
            ->get();
            
        return response()->json($logs);
    }
    
    public function getArchiveRadio(Request $request, $id)
    {
        // For real archive radio, we proxy data-service which caches OpenF1
        // Or we could directly hit OpenF1, but caching is better
        // For MVP, if there are cached openf1 records in DB we return them, else proxy
        
        $dataServiceUrl = env('DATA_SERVICE_BASE_URL', 'http://localhost:8001');
        try {
            $response = Http::timeout(10)->get("{$dataServiceUrl}/openf1/team-radio/{$id}");
            if ($response->successful()) {
                return response()->json($response->json());
            }
        } catch (\Exception $e) {
            // Log error
        }
        
        return response()->json([]); // Empty if failed
    }
}
