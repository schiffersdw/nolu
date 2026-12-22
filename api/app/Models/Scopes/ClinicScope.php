<?php

namespace App\Models\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

/**
 * Limits every query to the signed-in user's clinic, so one clinic can
 * never read or change another clinic's rows (route model binding included:
 * a foreign id simply returns 404).
 */
class ClinicScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $clinicId = Auth::user()?->clinic_id;

        if ($clinicId !== null) {
            $builder->where($model->qualifyColumn('clinic_id'), $clinicId);
        }
    }
}
