<?php

namespace App\Http\Controllers\Api;

use App\Enums\RecordStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\RecordResource;
use App\Models\MedicalRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MedicalRecordController extends Controller
{
    /**
     * GET /api/records?patient_id=3&open=1&recent=1
     * `open=1&recent=1` powers the "Recently created records" prompt.
     */
    public function index(Request $request)
    {
        $request->validate([
            'patient_id' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::enum(RecordStatus::class)],
            'open' => ['nullable', 'boolean'],
            'recent' => ['nullable', 'boolean'],
        ]);

        return RecordResource::collection(
            MedicalRecord::with(['patient', 'veterinarian'])
                ->when($request->filled('patient_id'), fn ($q) => $q->where('patient_id', $request->integer('patient_id')))
                ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
                ->when($request->boolean('open'), fn ($q) => $q->where('status', '!=', RecordStatus::Closed->value))
                ->when($request->boolean('recent'), fn ($q) => $q->where('record_date', '>=', today()->subDays(config('nolu.recent_record_days') - 1)))
                ->latest('record_date')->latest('id')
                ->paginate(50)
        );
    }

    /** POST /api/records — creates a draft. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'patient_id' => ['required', 'integer', $this->inClinic('patients')],
            'user_id' => ['nullable', 'integer', Rule::exists('users', 'id')->where('clinic_id', $this->clinicId())],
            'appointment_id' => ['nullable', 'integer', $this->inClinic('appointments')],
            'type' => ['required', 'string', 'max:100'],
        ]);

        $record = MedicalRecord::create($data + [
            'user_id' => $data['user_id'] ?? $request->user()->id,
            'status' => RecordStatus::Draft,
            'record_date' => today(),
        ]);

        return (new RecordResource($record->load(['patient', 'veterinarian'])))->response()->setStatusCode(201);
    }

    /** PATCH /api/records/{record}/status  { "status": "opened" | "closed" | "draft" } */
    public function updateStatus(Request $request, MedicalRecord $record): RecordResource
    {
        $next = RecordStatus::from($request->validate(['status' => ['required', Rule::enum(RecordStatus::class)]])['status']);

        if (! $record->status->canTransitionTo($next)) {
            throw ValidationException::withMessages(['status' => "A {$record->status->value} record can't move to {$next->value}."]);
        }
        if ($next === RecordStatus::Closed || $record->status === RecordStatus::Closed) {
            Gate::authorize('close-records');
        }

        $record->update([
            'status' => $next,
            'closed_at' => $next === RecordStatus::Closed ? now() : null,
        ]);

        return new RecordResource($record->load(['patient', 'veterinarian']));
    }
}
