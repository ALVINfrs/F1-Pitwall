<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('radio_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('race_id')->constrained()->cascadeOnDelete();
            $table->integer('driver_number');
            $table->enum('type', ['archive', 'ai_generated']);
            $table->text('message_text');
            $table->string('audio_path')->nullable();
            $table->enum('source', ['openf1', 'gemini_piper']);
            $table->integer('lap_number');
            $table->timestamp('occurred_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('radio_logs');
    }
};
