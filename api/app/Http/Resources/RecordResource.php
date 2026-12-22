<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\MedicalRecord */
class RecordResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'status' => $this->status->value,
            'record_date' => $this->record_date->toDateString(),
            'closed_at' => $this->closed_at?->toIso8601String(),
            'patient' => $this->whenLoaded('patient', fn () => $this->patient->only(['id', 'name', 'species'])),
            'veterinarian' => new StaffResource($this->whenLoaded('veterinarian')),
        ];
    }
}
