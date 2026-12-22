<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    protected $fillable = ['event', 'personal_app', 'personal_email', 'clinic_app', 'clinic_email'];

    protected function casts(): array
    {
        return ['personal_app' => 'boolean', 'personal_email' => 'boolean', 'clinic_app' => 'boolean', 'clinic_email' => 'boolean'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
