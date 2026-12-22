<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    use BelongsToClinic;

    protected $fillable = ['client_id', 'received_by', 'amount', 'method', 'credited_amount'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'credited_amount' => 'decimal:2'];
    }

    public function invoices(): BelongsToMany
    {
        return $this->belongsToMany(Invoice::class)->withPivot('amount');
    }
}
