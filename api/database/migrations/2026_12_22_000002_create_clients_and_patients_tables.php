<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->string('first_name');
            $table->string('last_name');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('phone_secondary')->nullable();
            $table->string('address')->nullable();
            $table->string('address_details')->nullable();
            $table->date('birthdate')->nullable();
            $table->string('discount')->default('None');
            $table->string('referral_source')->nullable();
            $table->json('tags')->nullable();
            $table->decimal('credit', 10, 2)->default(0);
            $table->boolean('app_installed')->default(false);
            $table->text('internal_notes')->nullable();
            $table->string('wellness_plan')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['clinic_id', 'last_name']);
        });

        // Co-owners / contact persons
        Schema::create('client_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->timestamps();
        });

        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('species', 40);
            $table->string('breed')->nullable();
            $table->string('crossbreed')->nullable();
            $table->string('sex', 10)->default('Unknown');
            $table->string('reproductive_status', 10)->default('Unknown');
            $table->date('date_of_birth')->nullable();
            $table->string('color')->nullable();
            $table->string('microchip', 30)->nullable();
            $table->string('tag_number')->nullable();
            $table->string('allergies')->nullable();
            $table->string('blood_type', 20)->nullable();
            $table->string('distinctive_marks')->nullable();
            $table->string('insurance_number')->nullable();
            $table->json('alerts')->nullable();
            $table->text('internal_notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->date('last_visit_on')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['clinic_id', 'is_active']);
            $table->index(['clinic_id', 'microchip']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patients');
        Schema::dropIfExists('client_contacts');
        Schema::dropIfExists('clients');
    }
};
