<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Communication;
use App\Models\Patient;
use App\Models\PatientWeight;
use App\Models\PreventiveReminder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Small health-card actions: weights, reminder due dates, communication log. */
class PatientHistoryController extends Controller
{
    /** POST /api/patients/{patient}/weights */
    public function storeWeight(Request $request, Patient $patient): JsonResponse
    {
        $data = $request->validate([
            'weight_kg' => ['required', 'numeric', 'min:0.01', 'max:2000'],
            'measured_on' => ['nullable', 'date', 'before_or_equal:today'],
        ]);

        $weight = $patient->weights()->create([
            'weight_kg' => $data['weight_kg'],
            'measured_on' => $data['measured_on'] ?? today()->toDateString(),
            'recorded_by' => $request->user()->id,
        ]);

        return response()->json($weight, 201);
    }

    /** DELETE /api/patients/{patient}/weights/{weight} */
    public function destroyWeight(Patient $patient, PatientWeight $weight): JsonResponse
    {
        $weight->delete();

        return response()->json(null, 204);
    }

    /** PATCH /api/patients/{patient}/reminders/{reminder}  { "due_on": "2027-08-28" } */
    public function updateReminder(Request $request, Patient $patient, PreventiveReminder $reminder): JsonResponse
    {
        $reminder->update($request->validate([
            'due_on' => ['required', 'date'],
            'administered_on' => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
        ]));

        return response()->json($reminder);
    }

    /** POST /api/patients/{patient}/communications — logs a message (sending is not wired yet). */
    public function storeCommunication(Request $request, Patient $patient): JsonResponse
    {
        $data = $request->validate([
            'channel' => ['required', 'in:SMS,Email,App message'],
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $log = Communication::create($data + [
            'client_id' => $patient->client_id,
            'patient_id' => $patient->id,
            'user_id' => $request->user()->id,
        ]);

        return response()->json($log, 201);
    }
}
