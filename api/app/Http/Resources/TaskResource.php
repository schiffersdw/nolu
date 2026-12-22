<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Task */
class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'starts_on' => $this->starts_on->toDateString(),
            'ends_on' => $this->ends_on?->toDateString(),
            'all_day' => $this->all_day,
            'start_time' => $this->start_time ? substr($this->start_time, 0, 5) : null,
            'end_time' => $this->end_time ? substr($this->end_time, 0, 5) : null,
            'recurrence' => $this->recurrence,
            'notes' => $this->notes,
            'keep_available' => $this->keep_available,
            'completed_at' => $this->completed_at?->toIso8601String(),
            'assignee' => new StaffResource($this->whenLoaded('assignee')),
            'patient' => $this->whenLoaded('patient', fn () => $this->patient?->only(['id', 'name'])),
            'room_id' => $this->room_id,
        ];
    }
}
