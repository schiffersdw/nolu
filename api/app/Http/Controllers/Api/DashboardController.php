<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Http\Resources\RecordResource;
use App\Models\Appointment;
use App\Models\MedicalRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Home: today's schedule and the records board. Tasks come from /api/tasks. */
class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $today = today();

        $appointments = Appointment::with(['patient.client', 'staff', 'room', 'visitType'])
            ->whereDate('starts_at', $today)
            ->orderBy('starts_at')
            ->get();

        $records = MedicalRecord::with(['patient', 'veterinarian'])
            ->where('record_date', '>=', $today->copy()->subDays(config('nolu.recent_record_days') - 1))
            ->latest('id')
            ->get()
            ->groupBy(fn ($r) => $r->status->value);

        return response()->json([
            'greeting_name' => $request->user()->name,
            'appointments' => AppointmentResource::collection($appointments),
            'records' => [
                'draft' => RecordResource::collection($records->get('draft', collect())),
                'opened' => RecordResource::collection($records->get('opened', collect())),
                'closed' => RecordResource::collection($records->get('closed', collect())),
            ],
        ]);
    }
}
