<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Patient */
class PatientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $dob = $this->date_of_birth;

        return [
            'id' => $this->id,
            'code' => 'NL-'.$this->id,
            'name' => $this->name,
            'species' => $this->species,
            'breed' => $this->breed,
            'crossbreed' => $this->crossbreed,
            'sex' => $this->sex,
            'reproductive_status' => $this->reproductive_status,
            'sex_code' => $this->sexCode(),
            'date_of_birth' => $dob?->toDateString(),
            'age' => $dob ? ['years' => (int) $dob->diffInYears(now()), 'months' => (int) $dob->copy()->addYears((int) $dob->diffInYears(now()))->diffInMonths(now())] : null,
            'color' => $this->color,
            'microchip' => $this->microchip,
            'tag_number' => $this->tag_number,
            'allergies' => $this->allergies,
            'blood_type' => $this->blood_type,
            'distinctive_marks' => $this->distinctive_marks,
            'insurance_number' => $this->insurance_number,
            'alerts' => $this->alerts ?? [],
            'internal_notes' => $this->internal_notes,
            'is_active' => $this->is_active,
            'last_visit_on' => $this->last_visit_on?->toDateString(),
            'created_on' => $this->created_at?->toDateString(),
            'client' => new ClientResource($this->whenLoaded('client')),
            'next_appointment' => $this->whenLoaded('nextAppointment', fn () => $this->nextAppointment ? [
                'id' => $this->nextAppointment->id,
                'starts_at' => $this->nextAppointment->starts_at->toIso8601String(),
                'visit_type' => $this->nextAppointment->visitType?->name,
            ] : null),
            'latest_weight_kg' => $this->whenLoaded('weights', fn () => $this->weights->last()?->weight_kg),
            'weights' => $this->whenLoaded('weights', fn () => $this->weights->map(fn ($w) => ['id' => $w->id, 'weight_kg' => $w->weight_kg, 'measured_on' => $w->measured_on->toDateString()])),
            'reminders' => $this->whenLoaded('reminders', fn () => $this->reminders->map(fn ($r) => [
                'id' => $r->id, 'protocol' => $r->protocol, 'item' => $r->item,
                'administered_on' => $r->administered_on?->toDateString(), 'due_on' => $r->due_on->toDateString(),
                'is_overdue' => $r->due_on->isPast() && ! $r->due_on->isToday(),
            ])),
            'medications' => $this->whenLoaded('medications', fn () => $this->medications->map(fn ($m) => [
                'id' => $m->id, 'name' => $m->name, 'quantity' => $m->quantity, 'instructions' => $m->instructions,
                'prescribed_on' => $m->prescribed_on->toDateString(), 'status' => $m->status, 'refills' => $m->refills_used.'/'.$m->refills_allowed,
            ])),
            'diagnostics' => $this->whenLoaded('diagnostics', fn () => $this->diagnostics->map(fn ($d) => Arr::only($d->toArray(), ['id', 'name', 'performed_on', 'result']))),
            'diagnoses' => $this->whenLoaded('diagnoses', fn () => $this->diagnoses->map(fn ($d) => Arr::only($d->toArray(), ['id', 'name', 'diagnosed_on']))),
            'diets' => $this->whenLoaded('diets', fn () => $this->diets->map(fn ($d) => Arr::only($d->toArray(), ['id', 'name', 'started_on', 'notes']))),
        ];
    }
}
