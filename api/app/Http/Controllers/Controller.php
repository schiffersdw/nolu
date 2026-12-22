<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Exists;
use Illuminate\Validation\Rule;

abstract class Controller
{
    /** `exists` rule limited to the signed-in user's clinic. */
    protected function inClinic(string $table, string $column = 'id'): Exists
    {
        return Rule::exists($table, $column)->where('clinic_id', Auth::user()->clinic_id);
    }

    protected function clinicId(): int
    {
        return Auth::user()->clinic_id;
    }
}
