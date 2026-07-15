<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\AnalysisLog;
use App\Models\RadioLog;

class GenerateAIRadio implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $analysisLog;

    /**
     * Create a new job instance.
     */
    public function __construct(AnalysisLog $analysisLog)
    {
        $this->analysisLog = $analysisLog;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // Construct the prompt context
        $rules = json_decode($this->analysisLog->fired_rules_json, true) ?? [];
        $recommendation = $this->analysisLog->recommendation_text;
        
        $prompt = "You are a Formula 1 Race Engineer on the team radio. 
The strategy system recommends: {$recommendation}.
Triggered by rules: " . implode(', ', $rules) . ".
Write a concise, realistic 1-sentence radio call to the driver giving this instruction. Do not use quotes or markdown.";

        $messageText = "";
        
        // Try calling Gemini API
        $apiKey = env('GEMINI_API_KEY');
        if ($apiKey) {
            try {
                $response = Http::post("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}", [
                    'contents' => [
                        ['parts' => [['text' => $prompt]]]
                    ]
                ]);

                if ($response->successful()) {
                    $json = $response->json();
                    if (isset($json['candidates'][0]['content']['parts'][0]['text'])) {
                        $messageText = trim($json['candidates'][0]['content']['parts'][0]['text']);
                    }
                } else {
                    Log::error("Gemini API Error: " . $response->body());
                }
            } catch (\Exception $e) {
                Log::error("Gemini connection error: " . $e->getMessage());
            }
        }

        // Template fallback if Gemini fails or is not configured
        if (empty($messageText)) {
            $messageText = "Box box. Box this lap. " . $recommendation;
        }

        // Call Data Service for TTS
        $audioUrl = null;
        $dataServiceUrl = env('DATA_SERVICE_BASE_URL', 'http://localhost:8001');
        
        try {
            $ttsResponse = Http::post("{$dataServiceUrl}/tts", [
                'text' => $messageText
            ]);
            
            if ($ttsResponse->successful()) {
                $audioUrl = $ttsResponse->json('audio_url');
            }
        } catch (\Exception $e) {
            Log::error("TTS connection error: " . $e->getMessage());
        }

        // Save Radio Log
        $radioLog = RadioLog::create([
            'race_id' => $this->analysisLog->race_id,
            'driver_number' => $this->analysisLog->driver_number,
            'type' => 'ai_generated',
            'message_text' => $messageText,
            'audio_path' => $audioUrl,
            'source' => 'gemini_piper',
            'lap_number' => $this->analysisLog->lap_number,
            'occurred_at' => now(),
        ]);

        // Note: In a complete implementation we would broadcast a Reverb event here
        // e.g. broadcast(new \App\Events\RadioMessageReady($radioLog));
    }
}
