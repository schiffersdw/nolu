<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\AppointmentRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\Client;
use App\Models\Service;
use App\Services\ScheduleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AppointmentController extends Controller
{
    private const WITH = ['patient.client', 'staff', 'room', 'visitType', 'services', 'forms'];

    public function __construct(private ScheduleService $schedule) {}

    /** GET /api/appointments?from=2026-12-21&to=2026-12-27&user_id=1&room_id=2 */
    public function index(Request $request)
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'user_id' => ['nullable', 'integer'],
            'room_id' => ['nullable', 'integer'],
            'patient_id' => ['nullable', 'integer'],
        ]);
        $from = Carbon::parse($data['from'] ?? today())->startOfDay();
        $to = Carbon::parse($data['to'] ?? $from)->endOfDay();

        return AppointmentResource::collection(
            Appointment::with(self::WITH)
                ->whereBetween('starts_at', [$from, $to])
                ->when($data['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v))
                ->when($data['room_id'] ?? null, fn ($q, $v) => $q->where('room_id', $v))
                ->when($data['patient_id'] ?? null, fn ($q, $v) => $q->where('patient_id', $v))
                ->orderBy('starts_at')
                ->get()
        );
    }

    public function show(Appointment $appointment): AppointmentResource
    {
        return new AppointmentResource($appointment->load(self::WITH));
    }

    /** POST /api/appointments — rejects double bookings; returns soft warnings (outside hours) in `meta`. */
    public function store(AppointmentRequest $request): JsonResponse
    {
        [$start, $end] = $this->window($request->input('starts_at'), $request->input('ends_at'));
        $this->guardConflicts($request->integer('user_id'), $request->input('room_id'), $start, $end);

        $appointment = DB::transaction(function () use ($request, $start, $end) {
            $patientId = $request->input('patient_id') ?: $this->createQuickPatient($request->input('quick'));

            $appointment = Appointment::create([
                'patient_id' => $patientId,
                'user_id' => $request->integer('user_id'),
                'room_id' => $request->input('room_id'),
                'visit_type_id' => $request->integer('visit_type_id'),
                'status' => $request->input('status', AppointmentStatus::Confirmed->value),
                'starts_at' => $start,
                'ends_at' => $end,
                'recurrence' => $request->input('recurrence'),
                'message_for_client' => $request->input('message_for_client'),
            ]);
            $this->syncExtras($appointment, $request);

            return $appointment;
        });

        return (new AppointmentResource($appointment->load(self::WITH)))
            ->additional(['meta' => ['warnings' => $this->schedule->warnings($this->clinicId(), $appointment->user_id, $start, $end)]])
            ->response()->setStatusCode(201);
    }

    /** PATCH /api/appointments/{appointment} — reschedule or change details. */
    public function update(AppointmentRequest $request, Appointment $appointment): AppointmentResource
    {
        [$start, $end] = $this->window($request->input('starts_at', $appointment->starts_at), $request->input('ends_at', $appointment->ends_at));
        if ($end <= $start) {
            throw ValidationException::withMessages(['ends_at' => 'End time must be after start.']);
        }
        $this->guardConflicts($request->integer('user_id', $appointment->user_id), $request->input('room_id', $appointment->room_id), $start, $end, $appointment->id);

        DB::transaction(function () use ($request, $appointment, $start, $end) {
            $appointment->update(collect($request->validated())->except(['service_ids', 'forms', 'quick'])->merge(['starts_at' => $start, 'ends_at' => $end])->all());
            $this->syncExtras($appointment, $request);
        });

        return (new AppointmentResource($appointment->load(self::WITH)))
            ->additional(['meta' => ['warnings' => $this->schedule->warnings($this->clinicId(), $appointment->user_id, $start, $end)]]);
    }

    /** PATCH /api/appointments/{appointment}/status  { "status": "Checked in" } */
    public function updateStatus(Request $request, Appointment $appointment): AppointmentResource
    {
        $data = $request->validate(['status' => ['required', Rule::enum(AppointmentStatus::class)]]);
        $appointment->update($data);

        if ($appointment->status === AppointmentStatus::Completed) {
            $appointment->patient()->update(['last_visit_on' => $appointment->starts_at->toDateString()]);
        }

        return new AppointmentResource($appointment->load(self::WITH));
    }

    /**
     * Parse start/end (ISO 8601, any offset) into the app timezone, which is
     * how datetimes are stored.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    private function window($start, $end): array
    {
        $tz = config('app.timezone');

        return [Carbon::parse($start)->setTimezone($tz), Carbon::parse($end)->setTimezone($tz)];
    }

    private function guardConflicts(int $staffId, $roomId, Carbon $start, Carbon $end, ?int $ignoreId = null): void
    {
        $conflicts = $this->schedule->conflicts($this->clinicId(), $staffId, $roomId ? (int) $roomId : null, $start, $end, $ignoreId);
        if ($conflicts) {
            throw ValidationException::withMessages($conflicts);
        }
    }

    private function syncExtras(Appointment $appointment, Request $request): void
    {
        if ($request->has('service_ids')) {
            $prices = Service::whereIn('id', $request->input('service_ids', []))->pluck('price', 'id');
            $appointment->services()->sync($prices->map(fn ($price) => ['price' => $price])->all());
        }
        if ($request->has('forms')) {
            $appointment->forms()->delete();
            $appointment->forms()->createMany(collect($request->input('forms', []))->unique()->map(fn ($f) => ['form_name' => $f])->all());
        }
    }

    /** Quick appointment: a minimal client + patient to complete at check-in. */
    private function createQuickPatient(array $quick): int
    {
        $client = Client::create([
            'first_name' => $quick['client_first_name'],
            'last_name' => $quick['client_last_name'] ?? '',
            'phone' => $quick['client_phone'] ?? null,
            'tags' => ['Incomplete profile'],
        ]);

        return $client->patients()->create([
            'clinic_id' => $client->clinic_id,
            'name' => $quick['patient_name'],
            'species' => $quick['species'],
        ])->id;
    }
}
