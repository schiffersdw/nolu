<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Appointment extends Model
{
    use BelongsToClinic;

    protected $fillable = [
        'patient_id', 'user_id', 'room_id', 'visit_type_id', 'status', 'starts_at', 'ends_at', 'recurrence', 'message_for_client',
    ];

    protected function casts(): array
    {
        return [
            'status' => AppointmentStatus::class,
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function visitType(): BelongsTo
    {
        return $this->belongsTo(VisitType::class);
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class)->withPivot('price');
    }

    public function forms(): HasMany
    {
        return $this->hasMany(AppointmentForm::class);
    }

    /** Appointments that overlap [start, end) and still block time. */
    public function scopeOverlapping(Builder $query, $start, $end): Builder
    {
        return $query->whereIn('status', AppointmentStatus::blocking())
            ->where('starts_at', '<', $end)
            ->where('ends_at', '>', $start);
    }
}
