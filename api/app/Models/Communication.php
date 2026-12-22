<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Communication extends Model
{
    use BelongsToClinic;

    protected $fillable = ['client_id', 'patient_id', 'user_id', 'channel', 'body'];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
