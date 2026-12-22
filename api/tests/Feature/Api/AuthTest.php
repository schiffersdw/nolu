<?php

namespace Tests\Feature\Api;

use App\Models\User;

class AuthTest extends ApiTestCase
{
    public function test_staff_can_log_in_and_get_a_token(): void
    {
        $user = User::factory()->create(['email' => 'vet@example.com']);

        $this->postJson('/api/login', ['email' => 'vet@example.com', 'password' => 'password'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'role'], 'clinic' => ['id', 'name']])
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'vet@example.com']);

        $this->postJson('/api/login', ['email' => 'vet@example.com', 'password' => 'nope'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_api_requires_a_token(): void
    {
        $this->getJson('/api/patients')->assertUnauthorized();
    }
}
