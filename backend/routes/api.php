<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\RaceAnalysisController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\RadioController;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// For MVP Phase 1, we make it unprotected so data-service can call it easily without auth overhead
Route::post('/races/{id}/analyze', [RaceAnalysisController::class, 'analyze']);

Route::get('/races/{id}/radio-ai', [RadioController::class, 'getAIRadio']);
Route::get('/races/{id}/radio-archive', [RadioController::class, 'getArchiveRadio']);
