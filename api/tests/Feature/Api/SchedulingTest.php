<?php

namespace Tests\Feature\Api;

use App\Enums\Role;
use App\Models\Client;
use App\Models\MedicalRecord;
use App\Models\Patient;
use App\Models\Room;
use App\Models\VisitType;
use App\Models\VisitTypeCategory;

class SchedulingTest extends ApiTestCase
{
    private function setUpClinic(Role $role = Role::Veterinarian): array
    {
        $user = $this->actingAsStaff($role);
        $client = Client::factory()->create(['clinic_id' => $user->clinic_id]);
        $patient = Patient::factory()->for($client)->create(['clinic_id' => $user->clinic_id]);
        $room = Room::create(['clinic_id' => $user->clinic_id, 'name' => 'Exam 1']);
        $cat = VisitTypeCategory::create(['clinic_id' => $user->clinic_id, 'name' => 'Exams']);
        $visit = VisitType::create(['clinic_id' => $user->clinic_id, 'visit_type_category_id' => $cat->id, 'name' => 'Wellness exam']);

        return [$user, $patient, $room, $visit];
    }

    public function test_double_booking_the_same_staff_member_is_rejected(): void
    {
        [$user, $patient, $room, $visit] = $this->setUpClinic();
        $slot = ['patient_id' => $patient->id, 'user_id' => $user->id, 'room_id' => $room->id, 'visit_type_id' => $visit->id,
            'starts_at' => today()->addDay()->setTime(10, 0)->toIso8601String(), 'ends_at' => today()->addDay()->setTime(10, 30)->toIso8601String()];

        $this->postJson('/api/appointments', $slot)->assertCreated()->assertJsonStructure(['meta' => ['warnings']]);
        $this->postJson('/api/appointments', ['starts_at' => today()->addDay()->setTime(10, 15)->toIso8601String()] + $slot)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['user_id', 'room_id']);
    }

    public function test_quick_appointment_creates_client_and_patient(): void
    {
        [$user, , , $visit] = $this->setUpClinic();

        $this->postJson('/api/appointments', [
            'quick' => ['client_first_name' => 'Walk', 'patient_name' => 'Rex', 'species' => 'Dog'],
            'user_id' => $user->id, 'visit_type_id' => $visit->id,
            'starts_at' => today()->addDays(2)->setTime(9, 0)->toIso8601String(), 'ends_at' => today()->addDays(2)->setTime(9, 20)->toIso8601String(),
        ])->assertCreated()->assertJsonPath('patient.name', 'Rex');

        $this->assertSame(['Incomplete profile'], Client::where('first_name', 'Walk')->first()->tags);
    }

    public function test_receptionist_cannot_close_a_record_and_bad_transitions_fail(): void
    {
        [$user, $patient] = $this->setUpClinic(Role::Receptionist);
        $record = MedicalRecord::create(['clinic_id' => $user->clinic_id, 'patient_id' => $patient->id, 'user_id' => $user->id, 'type' => 'Sick visit', 'status' => 'draft', 'record_date' => today()]);

        $this->patchJson("/api/records/{$record->id}/status", ['status' => 'closed'])->assertStatus(422); // draft → closed not allowed
        $this->patchJson("/api/records/{$record->id}/status", ['status' => 'opened'])->assertOk();
        $this->patchJson("/api/records/{$record->id}/status", ['status' => 'closed'])->assertForbidden();
    }
}
