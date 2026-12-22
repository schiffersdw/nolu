<?php

namespace App\Http\Requests;

use App\Enums\AppointmentStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Add appointment. Send `patient_id`, or a `quick` object to create a
 * minimal client + patient on the fly (the "quick appointment" mode).
 */
class AppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $clinicId = $this->user()->clinic_id;
        $creating = $this->isMethod('post');
        $in = fn (string $table) => Rule::exists($table, 'id')->where('clinic_id', $clinicId);

        return [
            'patient_id' => [$creating ? 'required_without:quick' : 'sometimes', 'nullable', 'integer', $in('patients')],
            'quick' => [$creating ? 'required_without:patient_id' : 'prohibited', 'nullable', 'array'],
            'quick.client_first_name' => ['required_with:quick', 'string', 'max:100'],
            'quick.client_last_name' => ['nullable', 'string', 'max:100'],
            'quick.client_phone' => ['nullable', 'string', 'max:40'],
            'quick.patient_name' => ['required_with:quick', 'string', 'max:100'],
            'quick.species' => ['required_with:quick', 'string', 'max:40'],

            'user_id' => [$creating ? 'required' : 'sometimes', 'integer', Rule::exists('users', 'id')->where('clinic_id', $clinicId)],
            'room_id' => ['sometimes', 'nullable', 'integer', $in('rooms')],
            'visit_type_id' => [$creating ? 'required' : 'sometimes', 'integer', $in('visit_types')],
            'status' => ['sometimes', Rule::in([AppointmentStatus::Requested->value, AppointmentStatus::Confirmed->value, AppointmentStatus::CheckedIn->value])],
            'starts_at' => [$creating ? 'required' : 'sometimes', 'date'],
            // on update the controller checks end > start against the stored values
            'ends_at' => array_values(array_filter([$creating ? 'required' : 'sometimes', 'date', $creating ? 'after:starts_at' : null])),
            'recurrence' => ['sometimes', 'nullable', Rule::in(['Every week', 'Every 2 weeks', 'Every month', 'Every year'])],
            'service_ids' => ['sometimes', 'array'],
            'service_ids.*' => ['integer', $in('services')],
            'forms' => ['sometimes', 'array'],
            'forms.*' => ['string', Rule::in(config('nolu.forms'))],
            'message_for_client' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
