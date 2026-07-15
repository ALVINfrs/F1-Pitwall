<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('races', function (Blueprint $table) {
            $table->id();
            $table->integer('year');
            $table->integer('round');
            $table->string('name');
            $table->string('location');
            $table->string('circuit_short_name');
            $table->integer('session_key')->nullable();
            $table->dateTime('date_start');
            $table->dateTime('date_end');
            $table->enum('status', ['upcoming', 'live', 'completed'])->default('upcoming');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('races');
    }
};
