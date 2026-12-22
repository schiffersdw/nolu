<?php

namespace Tests\Feature\Api;

use App\Enums\Role;
use App\Models\Clinic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function actingAsStaff(Role $role = Role::Veterinarian, ?Clinic $clinic = null): User
    {
        $user = User::factory()->role($role)->create(['clinic_id' => ($clinic ?? Clinic::factory()->create())->id]);
        Sanctum::actingAs($user);

        return $user;
    }
}
