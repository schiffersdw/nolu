<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Models\Clinic;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'clinic_id' => Clinic::factory(),
            'title' => 'Dr.',
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'role' => Role::Veterinarian,
            'email' => fake()->unique()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'color' => fake()->hexColor(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function role(Role $role): static
    {
        return $this->state(fn () => ['role' => $role, 'title' => $role === Role::Veterinarian ? 'Dr.' : null]);
    }

    public function unverified(): static
    {
        return $this->state(fn () => ['email_verified_at' => null]);
    }
}
