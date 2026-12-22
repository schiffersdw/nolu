<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\StaffResource;
use App\Models\Room;
use App\Models\Service;
use App\Models\User;
use App\Models\VisitType;
use Illuminate\Http\JsonResponse;

/** Option lists for forms: staff, rooms, services, visit types, document forms. */
class LookupController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'staff' => StaffResource::collection(User::where('clinic_id', $this->clinicId())->orderBy('last_name')->get()),
            'rooms' => Room::orderBy('position')->get(['id', 'name']),
            'services' => Service::where('is_active', true)->orderBy('name')->get(['id', 'name', 'price']),
            'visit_types' => VisitType::where('is_active', true)->orderBy('position')->get(['id', 'name', 'visit_type_category_id']),
            'forms' => config('nolu.forms'),
            'species' => ['Dog', 'Cat', 'Rabbit', 'Horse', 'Bird', 'Reptile', 'Other'],
        ]);
    }
}
