<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Patient extends Model
{
    use BelongsToClinic, HasFactory, SoftDeletes;

    protected $fillable = [
        'client_id', 'name', 'species', 'breed', 'crossbreed', 'sex', 'reproductive_status', 'date_of_birth', 'color',
        'microchip', 'tag_number', 'allergies', 'blood_type', 'distinctive_marks', 'insurance_number', 'alerts',
        'internal_notes', 'is_active', 'last_visit_on',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date:Y-m-d',
            'last_visit_on' => 'date:Y-m-d',
            'alerts' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function weights(): HasMany
    {
        return $this->hasMany(PatientWeight::class)->orderBy('measured_on');
    }

    public function reminders(): HasMany
    {
        return $this->hasMany(PreventiveReminder::class)->orderBy('due_on');
    }

    public function medications(): HasMany
    {
        return $this->hasMany(Medication::class)->latest('prescribed_on');
    }

    public function diagnostics(): HasMany
    {
        return $this->hasMany(Diagnostic::class)->latest('performed_on');
    }

    public function diagnoses(): HasMany
    {
        return $this->hasMany(Diagnosis::class)->latest('diagnosed_on');
    }

    public function diets(): HasMany
    {
        return $this->hasMany(Diet::class)->latest('started_on');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    /** The soonest upcoming appointment that still blocks time. */
    public function nextAppointment(): HasOne
    {
        return $this->hasOne(Appointment::class)->ofMany(
            ['starts_at' => 'min'],
            fn (Builder $q) => $q->where('starts_at', '>=', now())->whereIn('status', AppointmentStatus::blocking())
        );
    }

    public function records(): HasMany
    {
        return $this->hasMany(MedicalRecord::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /** Free-text search across patient and owner fields. */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);
        if ($term === '') {
            return $query;
        }
        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
        $id = preg_match('/^(?:#?nl-)?(\d+)$/i', $term, $m) ? (int) $m[1] : null;

        return $query->where(function (Builder $q) use ($like, $id) {
            $q->where('name', 'like', $like)
                ->orWhere('breed', 'like', $like)
                ->orWhere('microchip', 'like', $like)
                ->orWhereHas('client', fn (Builder $c) => $c->where('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('phone', 'like', $like));
            if ($id) {
                $q->orWhere('id', $id);
            }
        });
    }

    /** "M/N", "F/S", "M", "F" or "U" — used by the stats donut. */
    public function sexCode(): string
    {
        $base = ['Male' => 'M', 'Female' => 'F'][$this->sex] ?? 'U';
        $fixed = in_array($this->reproductive_status, ['Neutered', 'Spayed'], true);

        return $base.($fixed ? ($this->sex === 'Female' ? '/S' : '/N') : '');
    }
}
