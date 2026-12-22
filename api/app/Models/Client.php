<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    use BelongsToClinic, HasFactory, SoftDeletes;

    protected $fillable = [
        'first_name', 'last_name', 'email', 'phone', 'phone_secondary', 'address', 'address_details',
        'birthdate', 'discount', 'referral_source', 'tags', 'credit', 'app_installed', 'internal_notes', 'wellness_plan',
    ];

    protected $appends = ['name'];

    protected function casts(): array
    {
        return [
            'birthdate' => 'date:Y-m-d',
            'tags' => 'array',
            'credit' => 'decimal:2',
            'app_installed' => 'boolean',
        ];
    }

    public function patients(): HasMany
    {
        return $this->hasMany(Patient::class);
    }

    public function contacts(): HasMany
    {
        return $this->hasMany(ClientContact::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function unpaidInvoices(): HasMany
    {
        return $this->hasMany(Invoice::class)->where('balance', '>', 0)->orderBy('issued_on');
    }

    public function getNameAttribute(): string
    {
        return trim($this->first_name.' '.$this->last_name);
    }

    /** Sum of unpaid invoice balances. */
    public function outstandingBalance(): float
    {
        return round((float) $this->invoices()->sum('balance'), 2);
    }
}
