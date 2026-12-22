<?php

namespace Database\Factories;

use App\Models\Client;
use App\Models\Patient;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Patient>
 */
class PatientFactory extends Factory
{
    protected $model = Patient::class;

    public function definition(): array
    {
        return [
            'client_id' => Client::factory(),
            // keep the patient in its owner's clinic
            'clinic_id' => fn (array $attrs) => Client::withoutGlobalScopes()->find($attrs['client_id'])->clinic_id,
            'name' => fake()->firstName(),
            'species' => fake()->randomElement(['Dog', 'Cat']),
            'breed' => 'Mixed breed',
            'sex' => fake()->randomElement(['Male', 'Female']),
            'reproductive_status' => 'Intact',
            'date_of_birth' => fake()->dateTimeBetween('-12 years', '-3 months')->format('Y-m-d'),
            'alerts' => [],
            'is_active' => true,
        ];
    }
}
