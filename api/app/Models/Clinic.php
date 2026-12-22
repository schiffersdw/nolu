<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Clinic extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug', 'website', 'phone', 'email', 'address', 'logo_path', 'timezone'];

    protected $appends = ['booking_url'];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function businessHours(): HasMany
    {
        return $this->hasMany(BusinessHour::class)->whereNull('user_id')->orderBy('weekday');
    }

    public function getBookingUrlAttribute(): string
    {
        return rtrim(config('nolu.booking_base_url'), '/').'/'.$this->slug;
    }
}
