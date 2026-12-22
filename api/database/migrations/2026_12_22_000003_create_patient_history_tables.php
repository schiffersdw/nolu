<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patient_weights', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->decimal('weight_kg', 6, 2);
            $table->date('measured_on');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('preventive_reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('protocol');
            $table->string('item');
            $table->date('administered_on')->nullable();
            $table->date('due_on');
            $table->timestamps();
            $table->index('due_on');
        });

        Schema::create('medications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('quantity')->nullable();
            $table->text('instructions')->nullable();
            $table->date('prescribed_on');
            $table->string('status', 20)->default('Active');
            $table->unsignedSmallInteger('refills_used')->default(0);
            $table->unsignedSmallInteger('refills_allowed')->default(0);
            $table->timestamps();
        });

        Schema::create('diagnostics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->date('performed_on');
            $table->text('result')->nullable();
            $table->timestamps();
        });

        Schema::create('diagnoses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->date('diagnosed_on');
            $table->timestamps();
        });

        Schema::create('diets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->date('started_on');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('diets');
        Schema::dropIfExists('diagnoses');
        Schema::dropIfExists('diagnostics');
        Schema::dropIfExists('medications');
        Schema::dropIfExists('preventive_reminders');
        Schema::dropIfExists('patient_weights');
    }
};
