<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PreventiveReminder extends Model
{
    protected $fillable = ['protocol', 'item', 'administered_on', 'due_on'];

    protected function casts(): array
    {
        return ['administered_on' => 'date:Y-m-d', 'due_on' => 'date:Y-m-d'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }
}
