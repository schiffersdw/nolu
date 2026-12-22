<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StaffResource;
use App\Models\BusinessHour;
use App\Models\VisitTypeCategory;
use App\Support\NotificationEvents;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Clinic profile (managers only) and My profile (everyone). */
class SettingsController extends Controller
{
    // ---- Clinic profile ---------------------------------------------------

    public function showClinic(Request $request): JsonResponse
    {
        return response()->json($request->user()->clinic);
    }

    /** PUT /api/settings/clinic — renaming also changes the booking link slug. */
    public function updateClinic(Request $request): JsonResponse
    {
        Gate::authorize('manage-clinic');
        $clinic = $request->user()->clinic;

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'website' => ['nullable', 'url', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'timezone' => ['sometimes', 'timezone'],
        ]);

        if ($data['name'] !== $clinic->name) {
            $data['slug'] = $this->uniqueSlug($data['name'], $clinic->id);
        }
        $clinic->update($data);

        return response()->json($clinic->fresh());
    }

    /** POST /api/settings/clinic/logo (multipart, field "logo") */
    public function uploadLogo(Request $request): JsonResponse
    {
        Gate::authorize('manage-clinic');
        $request->validate(['logo' => ['required', 'image', 'max:2048']]);
        $clinic = $request->user()->clinic;

        if ($clinic->logo_path) {
            Storage::disk('public')->delete($clinic->logo_path);
        }
        $clinic->update(['logo_path' => $request->file('logo')->store("clinics/{$clinic->id}", 'public')]);

        return response()->json(['logo_url' => Storage::disk('public')->url($clinic->logo_path)]);
    }

    public function deleteLogo(Request $request): JsonResponse
    {
        Gate::authorize('manage-clinic');
        $clinic = $request->user()->clinic;
        if ($clinic->logo_path) {
            Storage::disk('public')->delete($clinic->logo_path);
            $clinic->update(['logo_path' => null]);
        }

        return response()->json(null, 204);
    }

    // ---- Hours (clinic and personal) ---------------------------------------

    public function clinicHours(): JsonResponse
    {
        return response()->json($this->hours(null));
    }

    public function updateClinicHours(Request $request): JsonResponse
    {
        Gate::authorize('manage-clinic');

        return response()->json($this->saveHours($request, null));
    }

    public function myHours(Request $request): JsonResponse
    {
        return response()->json($this->hours($request->user()->id));
    }

    public function updateMyHours(Request $request): JsonResponse
    {
        return response()->json($this->saveHours($request, $request->user()->id));
    }

    // ---- Visit types ---------------------------------------------------------

    /** GET /api/settings/clinic/visit-types — categories with every type and whether the clinic offers it. */
    public function clinicVisitTypes(): JsonResponse
    {
        return response()->json(
            VisitTypeCategory::with('visitTypes:id,visit_type_category_id,name,is_active')->orderBy('position')->get(['id', 'name'])
        );
    }

    /** PUT { "active_ids": [1,2,5] } */
    public function updateClinicVisitTypes(Request $request): JsonResponse
    {
        Gate::authorize('manage-clinic');
        $ids = $request->validate(['active_ids' => ['present', 'array'], 'active_ids.*' => ['integer']])['active_ids'];

        DB::transaction(function () use ($ids) {
            \App\Models\VisitType::query()->update(['is_active' => false]);
            \App\Models\VisitType::whereIn('id', $ids)->update(['is_active' => true]);
        });

        return $this->clinicVisitTypes();
    }

    /** GET /api/settings/profile/visit-types — ids the signed-in user can be booked for. */
    public function myVisitTypes(Request $request): JsonResponse
    {
        return response()->json(['ids' => $request->user()->visitTypes()->pluck('visit_types.id')]);
    }

    public function updateMyVisitTypes(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['present', 'array'],
            'ids.*' => ['integer', $this->inClinic('visit_types')],
        ]);
        $request->user()->visitTypes()->sync($data['ids']);

        return $this->myVisitTypes($request);
    }

    // ---- My account & notifications ------------------------------------------

    public function showProfile(Request $request): StaffResource
    {
        return new StaffResource($request->user());
    }

    public function updateProfile(Request $request): StaffResource
    {
        $user = $request->user();
        $data = $request->validate([
            'title' => ['nullable', Rule::in(['Dr.', 'Mr.', 'Ms.', 'Mx.'])],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:40'],
            'password' => ['sometimes', 'string', 'min:10', 'confirmed'],
        ]);
        $user->update($data);

        return new StaffResource($user);
    }

    /** GET /api/settings/profile/notifications — grouped like the UI, with defaults filled in. */
    public function notifications(Request $request): JsonResponse
    {
        $saved = $request->user()->notificationPreferences()->get()->keyBy('event');

        return response()->json(collect(NotificationEvents::GROUPS)->map(fn ($events, $group) => [
            'group' => $group,
            'events' => collect($events)->map(function ($def, $key) use ($saved) {
                [$label, $pa, $pe, $ca, $ce] = $def;
                $row = $saved->get($key);

                return [
                    'event' => $key,
                    'label' => $label,
                    'personal_app' => $row?->personal_app ?? $pa,
                    'personal_email' => $pe === null ? null : ($row?->personal_email ?? $pe),
                    'clinic_app' => $row?->clinic_app ?? $ca,
                    'clinic_email' => $ce === null ? null : ($row?->clinic_email ?? $ce),
                ];
            })->values(),
        ])->values());
    }

    /** PUT { "preferences": [{ "event": "...", "personal_app": true, ... }] } */
    public function updateNotifications(Request $request): JsonResponse
    {
        $data = $request->validate([
            'preferences' => ['required', 'array'],
            'preferences.*.event' => ['required', Rule::in(array_keys(NotificationEvents::all()))],
            'preferences.*.personal_app' => ['boolean'],
            'preferences.*.personal_email' => ['nullable', 'boolean'],
            'preferences.*.clinic_app' => ['boolean'],
            'preferences.*.clinic_email' => ['nullable', 'boolean'],
        ]);

        $defs = NotificationEvents::all();
        foreach ($data['preferences'] as $pref) {
            $def = $defs[$pref['event']];
            $request->user()->notificationPreferences()->updateOrCreate(['event' => $pref['event']], [
                'personal_app' => $pref['personal_app'] ?? $def[1],
                // channels the event doesn't offer stay null
                'personal_email' => $def[2] === null ? null : ($pref['personal_email'] ?? $def[2]),
                'clinic_app' => $pref['clinic_app'] ?? $def[3],
                'clinic_email' => $def[4] === null ? null : ($pref['clinic_email'] ?? $def[4]),
            ]);
        }

        return $this->notifications($request);
    }

    // ---- helpers ---------------------------------------------------------------

    private function hours(?int $userId): array
    {
        $rows = BusinessHour::where('user_id', $userId)->get()->keyBy('weekday');

        return collect(range(0, 6))->map(fn ($d) => [
            'weekday' => $d,
            'is_open' => (bool) ($rows[$d]->is_open ?? false),
            'opens_at' => substr((string) ($rows[$d]->opens_at ?? '08:00'), 0, 5),
            'closes_at' => substr((string) ($rows[$d]->closes_at ?? '17:00'), 0, 5),
        ])->all();
    }

    /** PUT { "days": [{ "weekday": 1, "is_open": true, "opens_at": "08:00", "closes_at": "18:00" }, …] } */
    private function saveHours(Request $request, ?int $userId): array
    {
        $data = $request->validate([
            'days' => ['required', 'array', 'max:7'],
            'days.*.weekday' => ['required', 'integer', 'between:0,6', 'distinct'],
            'days.*.is_open' => ['required', 'boolean'],
            'days.*.opens_at' => ['required_if:days.*.is_open,true', 'nullable', 'date_format:H:i'],
            'days.*.closes_at' => ['required_if:days.*.is_open,true', 'nullable', 'date_format:H:i'],
        ]);

        foreach ($data['days'] as $day) {
            if ($day['is_open'] && $day['closes_at'] <= $day['opens_at']) {
                abort(422, "Closing time must be after opening time on weekday {$day['weekday']}.");
            }
            BusinessHour::updateOrCreate(
                ['clinic_id' => $this->clinicId(), 'user_id' => $userId, 'weekday' => $day['weekday']],
                ['is_open' => $day['is_open'], 'opens_at' => $day['opens_at'] ?? '08:00', 'closes_at' => $day['closes_at'] ?? '17:00']
            );
        }

        return $this->hours($userId);
    }

    private function uniqueSlug(string $name, int $clinicId): string
    {
        $base = Str::slug($name) ?: 'clinic';
        $slug = $base;
        for ($i = 2; \App\Models\Clinic::where('slug', $slug)->whereKeyNot($clinicId)->exists(); $i++) {
            $slug = "{$base}-{$i}";
        }

        return $slug;
    }
}
