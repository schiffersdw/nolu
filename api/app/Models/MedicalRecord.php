<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MedicalRecord extends Model
{
    use BelongsToClinic;

    protected $fillable = ['patient_id', 'user_id', 'appointment_id', 'type', 'status', 'record_date', 'closed_at'];

    protected function casts(): array
    {
        return ['status' => \App\Enums\RecordStatus::class, 'record_date' => 'date:Y-m-d', 'closed_at' => 'datetime'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function veterinarian(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
