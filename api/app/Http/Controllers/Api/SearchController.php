<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PatientResource;
use App\Models\Patient;
use Illuminate\Http\Request;

/** GET /api/search?q= — patient/client lookup used by the top bar and the appointment form. */
class SearchController extends Controller
{
    public function __invoke(Request $request)
    {
        $request->validate(['q' => ['required', 'string', 'min:2', 'max:100']]);

        return PatientResource::collection(
            Patient::with(['client', 'reminders'])->active()->search($request->string('q'))->limit(8)->get()
        );
    }
}
