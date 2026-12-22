<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientWeight extends Model
{
    protected $fillable = ['weight_kg', 'measured_on', 'recorded_by'];

    protected function casts(): array
    {
        return ['weight_kg' => 'float', 'measured_on' => 'date:Y-m-d'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
