<?php

namespace Tests\Feature\Api;

use App\Models\Client;
use App\Models\Clinic;
use App\Models\Patient;

/** One clinic must never see or change another clinic's data. */
class ClinicIsolationTest extends ApiTestCase
{
    public function test_patient_list_only_contains_own_clinic(): void
    {
        $mine = Clinic::factory()->create();
        $other = Clinic::factory()->create();
        $ownPatient = Patient::factory()->for(Client::factory()->for($mine))->create();
        Patient::factory()->for(Client::factory()->for($other))->create();

        $this->actingAsStaff(clinic: $mine);

        $this->getJson('/api/patients')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ownPatient->id);
    }

    public function test_other_clinics_patient_returns_404(): void
    {
        $foreign = Patient::factory()->create(); // its own new clinic
        $this->actingAsStaff();

        $this->getJson("/api/patients/{$foreign->id}")->assertNotFound();
        $this->patchJson("/api/patients/{$foreign->id}", ['name' => 'Hacked'])->assertNotFound();
        $this->assertSame($foreign->name, Patient::withoutGlobalScopes()->find($foreign->id)->name);
    }

    public function test_cannot_assign_patient_to_another_clinics_client(): void
    {
        $clinic = Clinic::factory()->create();
        $patient = Patient::factory()->for(Client::factory()->for($clinic))->create();
        $foreignClient = Client::factory()->create();
        $this->actingAsStaff(clinic: $clinic);

        $this->patchJson("/api/patients/{$patient->id}/owner", ['client_id' => $foreignClient->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors('client_id');
    }
}
