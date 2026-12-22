<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->decimal('price', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('visit_type_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('visit_types', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('visit_type_category_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->boolean('is_active')->default(true); // offered by the clinic
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        // Visit types a staff member can be booked for (My profile → Visit types)
        Schema::create('user_visit_type', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('visit_type_id')->constrained()->cascadeOnDelete();
            $table->primary(['user_id', 'visit_type_id']);
        });

        // user_id null = clinic business hours; set = a staff member's own hours
        Schema::create('business_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('clinic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('weekday'); // 0 = Sunday … 6 = Saturday
            $table->boolean('is_open')->default(true);
            $table->time('opens_at')->default('08:00');
            $table->time('closes_at')->default('18:00');
            $table->timestamps();
            $table->unique(['clinic_id', 'user_id', 'weekday']);
        });

        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('event', 60); // see App\Support\NotificationEvents
            $table->boolean('personal_app')->default(true);
            $table->boolean('personal_email')->nullable();
            $table->boolean('clinic_app')->default(false);
            $table->boolean('clinic_email')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'event']);
        });

        // The bell menu
        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('message');
            $table->string('link')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_notifications');
        Schema::dropIfExists('notification_preferences');
        Schema::dropIfExists('business_hours');
        Schema::dropIfExists('user_visit_type');
        Schema::dropIfExists('visit_types');
        Schema::dropIfExists('visit_type_categories');
        Schema::dropIfExists('services');
        Schema::dropIfExists('rooms');
    }
};
