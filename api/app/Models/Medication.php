<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Medication extends Model
{
    protected $fillable = ['name', 'quantity', 'instructions', 'prescribed_on', 'status', 'refills_used', 'refills_allowed'];

    protected function casts(): array
    {
        return ['prescribed_on' => 'date:Y-m-d'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
