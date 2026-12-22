<?php

namespace Tests\Feature\Api;

use App\Models\Client;
use App\Models\Patient;

class PatientTest extends ApiTestCase
{
    public function test_wizard_creates_client_and_patient_from_age(): void
    {
        $this->actingAsStaff();

        $this->postJson('/api/patients', [
            'client' => ['first_name' => 'Ana', 'last_name' => 'Lopez', 'phone' => '+1 555 0100'],
            'name' => 'Luna', 'species' => 'Cat', 'sex' => 'Female', 'reproductive_status' => 'Spayed',
            'age_years' => 2, 'alerts' => ['Shy'],
        ])->assertCreated()
            ->assertJsonPath('name', 'Luna')
            ->assertJsonPath('client.name', 'Ana Lopez')
            ->assertJsonPath('date_of_birth', today()->subYears(2)->toDateString());

        $this->assertSame(1, Client::count());
        $this->assertSame(['Shy'], Patient::first()->alerts);
    }

    public function test_search_finds_by_owner_phone_and_code(): void
    {
        $user = $this->actingAsStaff();
        $client = Client::factory()->create(['clinic_id' => $user->clinic_id, 'phone' => '+1 503 555 0187']);
        $patient = Patient::factory()->for($client)->create(['clinic_id' => $user->clinic_id, 'name' => 'Juniper']);

        $this->getJson('/api/patients?q=555 0187')->assertJsonPath('data.0.id', $patient->id);
        $this->getJson('/api/patients?q=NL-'.$patient->id)->assertJsonPath('data.0.id', $patient->id);
    }

    public function test_archived_patients_are_hidden_by_default(): void
    {
        $user = $this->actingAsStaff();
        $client = Client::factory()->create(['clinic_id' => $user->clinic_id]);
        $patient = Patient::factory()->for($client)->create(['clinic_id' => $user->clinic_id]);

        $this->patchJson("/api/patients/{$patient->id}/archive", ['active' => false])->assertOk();

        $this->getJson('/api/patients')->assertJsonCount(0, 'data');
        $this->getJson('/api/patients?status=all')->assertJsonCount(1, 'data');
    }
}
