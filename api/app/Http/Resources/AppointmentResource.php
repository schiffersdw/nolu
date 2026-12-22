<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Appointment */
class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'recurrence' => $this->recurrence,
            'message_for_client' => $this->message_for_client,
            'patient' => $this->whenLoaded('patient', fn () => [
                'id' => $this->patient->id,
                'name' => $this->patient->name,
                'species' => $this->patient->species,
                'client' => $this->patient->relationLoaded('client') ? ['id' => $this->patient->client->id, 'name' => $this->patient->client->name] : null,
            ]),
            'staff' => new StaffResource($this->whenLoaded('staff')),
            'room' => $this->whenLoaded('room', fn () => $this->room?->only(['id', 'name'])),
            'visit_type' => $this->whenLoaded('visitType', fn () => $this->visitType->only(['id', 'name'])),
            'services' => $this->whenLoaded('services', fn () => $this->services->map(fn ($s) => ['id' => $s->id, 'name' => $s->name, 'price' => (float) $s->pivot->price])),
            'estimated_price' => $this->whenLoaded('services', fn () => round($this->services->sum(fn ($s) => (float) $s->pivot->price), 2)),
            'forms' => $this->whenLoaded('forms', fn () => $this->forms->pluck('form_name')),
        ];
    }
}
