<?php

namespace App\Models;

use App\Models\Concerns\BelongsToClinic;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VisitTypeCategory extends Model
{
    use BelongsToClinic;

    protected $fillable = ['name', 'position'];

    public function visitTypes(): HasMany
    {
        return $this->hasMany(VisitType::class)->orderBy('position');
    }
}
