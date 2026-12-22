<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BusinessHour extends Model
{
    use BelongsToClinic;

    protected $fillable = ['user_id', 'weekday', 'is_open', 'opens_at', 'closes_at'];

    protected function casts(): array
    {
        return ['is_open' => 'boolean', 'weekday' => 'integer'];
    }
}
