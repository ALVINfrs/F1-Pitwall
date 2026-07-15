<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('race_id')->constrained()->cascadeOnDelete();
            $table->integer('driver_number');
            $table->integer('lap_number');
            $table->decimal('certainty_factor', 3, 2);
            $table->enum('band', ['low', 'moderate', 'high']);
            $table->json('fired_rules_json');
            $table->text('recommendation_text');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_logs');
    }
};
