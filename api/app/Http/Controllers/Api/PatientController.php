<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PatientRequest;
use App\Http\Resources\ClientResource;
use App\Http\Resources\PatientResource;
use App\Models\Client;
use App\Models\Patient;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PatientController extends Controller
{
    private const SORTS = ['name', 'species', 'sex', 'date_of_birth', 'color', 'created_at', 'client'];

    /** GET /api/patients — list with filters, search, sorting and pagination. */
    public function index(Request $request)
    {
        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);

        return PatientResource::collection(
            $this->filtered($request)->with(['client', 'nextAppointment.visitType'])->paginate($perPage)->withQueryString()
        );
    }

    /** GET /api/patients/stats — the four donut charts. */
    public function stats(Request $request): JsonResponse
    {
        $patients = Patient::query()
            ->when($request->input('status', 'active') === 'active', fn ($q) => $q->active())
            ->get(['id', 'species', 'breed', 'sex', 'reproductive_status', 'date_of_birth']);

        $count = fn ($items) => $items->countBy()->sortDesc()->map(fn ($n, $label) => ['label' => (string) $label, 'count' => $n])->values();

        return response()->json([
            'total' => $patients->count(),
            'species' => $count($patients->pluck('species')),
            'breeds' => $count($patients->pluck('breed')->map(fn ($b) => $b ?: 'Unknown'))->take(5)->values(),
            'age' => $count($patients->map(function ($p) {
                $years = $p->date_of_birth?->diffInYears(now());

                return match (true) {
                    $years === null => 'Unknown',
                    $years < 1 => 'Up to a year',
                    $years <= 7 => '1 to 7 years',
                    default => 'Over 7 years',
                };
            })),
            'reproductive_status' => $count($patients->map->sexCode()),
        ]);
    }

    /** GET /api/patients/export — CSV with the same filters as the list. */
    public function export(Request $request): StreamedResponse
    {
        $query = $this->filtered($request)->with('client');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Patient', 'Species', 'Breed', 'Sex', 'Repro', 'DOB', 'Color', 'Microchip', 'Client', 'Phone', 'Email', 'Address', 'Created']);
            $query->chunk(500, function ($rows) use ($out) {
                foreach ($rows as $p) {
                    fputcsv($out, [
                        'NL-'.$p->id, $p->name, $p->species, $p->breed, $p->sex, $p->reproductive_status,
                        $p->date_of_birth?->format('m-d-Y'), $p->color, $p->microchip, $p->client?->name,
                        $p->client?->phone, $p->client?->email, $p->client?->address, $p->created_at?->format('m-d-Y'),
                    ]);
                }
            });
            fclose($out);
        }, 'patients-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv']);
    }

    /** GET /api/patients/{patient} — health card. */
    public function show(Patient $patient): PatientResource
    {
        $patient->load([
            'client.contacts', 'client.unpaidInvoices', 'client.patients',
            'weights', 'reminders', 'medications', 'diagnostics', 'diagnoses', 'diets', 'nextAppointment.visitType',
        ]);

        return new PatientResource($patient);
    }

    /** POST /api/patients — wizard; creates the client too when `client` is sent. */
    public function store(PatientRequest $request): JsonResponse
    {
        $patient = DB::transaction(function () use ($request) {
            $client = $request->filled('client_id')
                ? Client::findOrFail($request->integer('client_id'))
                : Client::create($request->validated('client'));

            if ($request->filled('wellness_plan')) {
                $client->update(['wellness_plan' => $request->input('wellness_plan')]);
            }

            return $client->patients()->create($request->patientData() + ['clinic_id' => $client->clinic_id]);
        });

        return (new PatientResource($patient->load('client')))->response()->setStatusCode(201);
    }

    /** PATCH /api/patients/{patient} — wizard edit; alerts and notes too. */
    public function update(PatientRequest $request, Patient $patient): PatientResource
    {
        DB::transaction(function () use ($request, $patient) {
            if ($request->has('client') && $request->input('client')) {
                $patient->client->update($request->validated('client'));
            }
            if ($request->filled('wellness_plan')) {
                $patient->client->update(['wellness_plan' => $request->input('wellness_plan')]);
            }
            $patient->update($request->patientData());
        });

        return new PatientResource($patient->fresh('client'));
    }

    /** PATCH /api/patients/{patient}/archive  { "active": false } */
    public function archive(Request $request, Patient $patient): PatientResource
    {
        $patient->update(['is_active' => $request->validate(['active' => ['required', 'boolean']])['active']]);

        return new PatientResource($patient);
    }

    /** PATCH /api/patients/{patient}/owner  { "client_id": 7 } */
    public function changeOwner(Request $request, Patient $patient): PatientResource
    {
        $data = $request->validate(['client_id' => ['required', 'integer', $this->inClinic('clients')]]);
        $patient->update(['client_id' => $data['client_id']]);

        return new PatientResource($patient->load('client'));
    }

    private function filtered(Request $request): Builder
    {
        $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'species' => ['nullable', 'string', 'max:40'],
            'sex' => ['nullable', 'in:Male,Female,Unknown'],
            'status' => ['nullable', 'in:active,all,archived'],
            'only_new' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'in:'.implode(',', self::SORTS)],
            'dir' => ['nullable', 'in:asc,desc'],
        ]);

        $sort = $request->input('sort', 'created_at');
        $dir = $request->input('dir', $sort === 'created_at' ? 'desc' : 'asc');

        return Patient::query()
            ->search($request->input('q'))
            ->when($request->input('status', 'active') === 'active', fn ($q) => $q->where('is_active', true))
            ->when($request->input('status') === 'archived', fn ($q) => $q->where('is_active', false))
            ->when($request->filled('species'), fn ($q) => $q->where('species', $request->input('species')))
            ->when($request->filled('sex'), fn ($q) => $q->where('sex', $request->input('sex')))
            ->when($request->boolean('only_new'), fn ($q) => $q->where('created_at', '>=', now()->subDays(config('nolu.new_patient_days'))))
            ->when(
                $sort === 'client',
                fn ($q) => $q->orderBy(Client::select('last_name')->whereColumn('clients.id', 'patients.client_id'), $dir),
                fn ($q) => $q->orderBy($sort, $dir)
            )
            ->orderBy('id');
    }
}
