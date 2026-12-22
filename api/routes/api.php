<?php

use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\LookupController;
use App\Http\Controllers\Api\MedicalRecordController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\PatientHistoryController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/lookups', LookupController::class);
    Route::get('/dashboard', DashboardController::class);
    Route::get('/search', SearchController::class);

    // Patients
    Route::get('/patients/stats', [PatientController::class, 'stats']);
    Route::get('/patients/export', [PatientController::class, 'export']);
    Route::apiResource('patients', PatientController::class)->except('destroy');
    Route::patch('/patients/{patient}/archive', [PatientController::class, 'archive']);
    Route::patch('/patients/{patient}/owner', [PatientController::class, 'changeOwner']);

    Route::scopeBindings()->group(function () {
        Route::post('/patients/{patient}/weights', [PatientHistoryController::class, 'storeWeight']);
        Route::delete('/patients/{patient}/weights/{weight}', [PatientHistoryController::class, 'destroyWeight']);
        Route::patch('/patients/{patient}/reminders/{reminder}', [PatientHistoryController::class, 'updateReminder']);
    });
    Route::post('/patients/{patient}/communications', [PatientHistoryController::class, 'storeCommunication']);

    // Clients & billing
    Route::get('/clients', [ClientController::class, 'index']);
    Route::get('/clients/{client}', [ClientController::class, 'show']);
    Route::patch('/clients/{client}', [ClientController::class, 'update']);
    Route::post('/clients/{client}/payments', [ClientController::class, 'storePayment']);
    Route::post('/clients/{client}/credit-notes', [ClientController::class, 'storeCreditNote']);

    // Scheduling
    Route::apiResource('appointments', AppointmentController::class)->except('destroy');
    Route::patch('/appointments/{appointment}/status', [AppointmentController::class, 'updateStatus']);

    Route::get('/records', [MedicalRecordController::class, 'index']);
    Route::post('/records', [MedicalRecordController::class, 'store']);
    Route::patch('/records/{record}/status', [MedicalRecordController::class, 'updateStatus']);

    Route::apiResource('tasks', TaskController::class)->except('show');
    Route::patch('/tasks/{task}/complete', [TaskController::class, 'complete']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);

    // Settings
    Route::prefix('settings')->controller(SettingsController::class)->group(function () {
        Route::get('/clinic', 'showClinic');
        Route::put('/clinic', 'updateClinic');
        Route::post('/clinic/logo', 'uploadLogo');
        Route::delete('/clinic/logo', 'deleteLogo');
        Route::get('/clinic/hours', 'clinicHours');
        Route::put('/clinic/hours', 'updateClinicHours');
        Route::get('/clinic/visit-types', 'clinicVisitTypes');
        Route::put('/clinic/visit-types', 'updateClinicVisitTypes');

        Route::get('/profile', 'showProfile');
        Route::put('/profile', 'updateProfile');
        Route::get('/profile/hours', 'myHours');
        Route::put('/profile/hours', 'updateMyHours');
        Route::get('/profile/visit-types', 'myVisitTypes');
        Route::put('/profile/visit-types', 'updateMyVisitTypes');
        Route::get('/profile/notifications', 'notifications');
        Route::put('/profile/notifications', 'updateNotifications');
    });
});
