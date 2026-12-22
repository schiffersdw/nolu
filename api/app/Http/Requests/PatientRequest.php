<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Add/Edit patient wizard. On create, send either `client_id` (existing
 * client) or a `client` object (new client). Age can be sent as
 * `date_of_birth` or as `age_years` / `age_months` / `age_days`.
 */
class PatientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $clinicId = $this->user()->clinic_id;
        $req = $creating ? 'required' : 'sometimes';

        return [
            'client_id' => [$creating ? 'required_without:client' : 'sometimes', 'nullable', 'integer', Rule::exists('clients', 'id')->where('clinic_id', $clinicId)],
            'client' => [$creating ? 'required_without:client_id' : 'sometimes', 'nullable', 'array'],
            'client.first_name' => ['required_with:client', 'string', 'max:100'],
            'client.last_name' => ['required_with:client', 'string', 'max:100'],
            'client.email' => ['nullable', 'email', 'max:255'],
            'client.phone' => ['nullable', 'string', 'max:40'],
            'client.phone_secondary' => ['nullable', 'string', 'max:40'],
            'client.address' => ['nullable', 'string', 'max:255'],
            'client.address_details' => ['nullable', 'string', 'max:255'],
            'client.birthdate' => ['nullable', 'date', 'before:today'],
            'client.discount' => ['nullable', 'string', 'max:40'],
            'client.referral_source' => ['nullable', 'string', 'max:60'],
            'client.tags' => ['nullable', 'array'],
            'client.tags.*' => ['string', 'max:40'],

            'name' => [$req, 'string', 'max:100'],
            'species' => [$req, 'string', 'max:40'],
            'breed' => ['nullable', 'string', 'max:100'],
            'crossbreed' => ['nullable', 'string', 'max:100'],
            'sex' => ['sometimes', Rule::in(['Male', 'Female', 'Unknown'])],
            'reproductive_status' => ['sometimes', Rule::in(['Intact', 'Neutered', 'Spayed', 'Unknown'])],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:today'],
            'age_years' => ['nullable', 'integer', 'min:0', 'max:60'],
            'age_months' => ['nullable', 'integer', 'min:0', 'max:11'],
            'age_days' => ['nullable', 'integer', 'min:0', 'max:30'],
            'color' => ['nullable', 'string', 'max:100'],
            'microchip' => ['nullable', 'string', 'max:30'],
            'tag_number' => ['nullable', 'string', 'max:60'],
            'allergies' => ['nullable', 'string', 'max:255'],
            'blood_type' => ['nullable', 'string', 'max:20'],
            'distinctive_marks' => ['nullable', 'string', 'max:255'],
            'insurance_number' => ['nullable', 'string', 'max:60'],
            'alerts' => ['nullable', 'array'],
            'alerts.*' => ['string', 'max:40'],
            'internal_notes' => ['nullable', 'string', 'max:5000'],
            'wellness_plan' => ['nullable', 'string', 'max:100'],
        ];
    }

    /** Patient columns from the request, with age converted to a date of birth. */
    public function patientData(): array
    {
        $data = collect($this->validated())->except(['client_id', 'client', 'age_years', 'age_months', 'age_days', 'wellness_plan'])->all();

        if (! $this->filled('date_of_birth') && ($this->filled('age_years') || $this->filled('age_months') || $this->filled('age_days'))) {
            $data['date_of_birth'] = today()
                ->subYears((int) $this->input('age_years', 0))
                ->subMonths((int) $this->input('age_months', 0))
                ->subDays((int) $this->input('age_days', 0))
                ->toDateString();
        }

        return $data;
    }
}
