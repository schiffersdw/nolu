<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The bell menu. */
class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()->inbox()->limit(50)->get(['id', 'message', 'link', 'read_at', 'created_at']);

        return response()->json([
            'unread' => $request->user()->inbox()->whereNull('read_at')->count(),
            'data' => $items,
        ]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->inbox()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['unread' => 0]);
    }
}
