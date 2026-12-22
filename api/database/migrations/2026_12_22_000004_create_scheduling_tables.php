<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete(); // staff member
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('visit_type_id')->constrained()->restrictOnDelete();
            $table->string('status', 20)->default('Confirmed'); // see App\Enums\AppointmentStatus
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('recurrence', 30)->nullable();
            $table->text('message_for_client')->nullable();
            $table->timestamps();
            $table->index(['clinic_id', 'starts_at']);
            $table->index(['user_id', 'starts_at']);
        });

        Schema::create('appointment_service', function (Blueprint $table) {
            $table->foreignId('appointment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->restrictOnDelete();
            $table->decimal('price', 10, 2); // price at booking time
            $table->primary(['appointment_id', 'service_id']);
        });

        Schema::create('appointment_forms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('appointment_id')->constrained()->cascadeOnDelete();
            $table->string('form_name');
            $table->timestamps();
        });

        Schema::create('medical_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete(); // veterinarian
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type');
            $table->string('status', 10)->default('draft'); // draft → opened → closed
            $table->date('record_date');
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->index(['clinic_id', 'record_date']);
        });

        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // assignee
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('patient_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->boolean('all_day')->default(true);
            $table->time('start_time')->nullable();
            $table->time('end_time')->nullable();
            $table->string('recurrence', 20)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('keep_available')->default(true);
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->index(['clinic_id', 'starts_on']);
        });

        // "Add communication" / "Send message" log
        Schema::create('communications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('channel', 20); // SMS, Email, App message
            $table->text('body');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('communications');
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('medical_records');
        Schema::dropIfExists('appointment_forms');
        Schema::dropIfExists('appointment_service');
        Schema::dropIfExists('appointments');
    }
};
