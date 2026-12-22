<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ClientResource;
use App\Models\Client;
use App\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    /** GET /api/clients?q= — owner picker in the wizard and Change owner. */
    public function index(Request $request)
    {
        $term = trim((string) $request->input('q'));
        $like = '%'.$term.'%';

        return ClientResource::collection(
            Client::query()
                ->when($term !== '', fn ($q) => $q->where(fn ($w) => $w->where('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like)))
                ->withSum('invoices', 'balance')
                ->orderBy('last_name')
                ->paginate(min((int) $request->input('per_page', 50), 100))
        );
    }

    /** GET /api/clients/{client} — right-hand panel of the health card. */
    public function show(Client $client): ClientResource
    {
        return new ClientResource($client->load(['contacts', 'unpaidInvoices', 'patients']));
    }

    /** PATCH /api/clients/{client} — details, tags, internal notes, co-owners. */
    public function update(Request $request, Client $client): ClientResource
    {
        $data = $request->validate([
            'first_name' => ['sometimes', 'string', 'max:100'],
            'last_name' => ['sometimes', 'string', 'max:100'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'phone_secondary' => ['sometimes', 'nullable', 'string', 'max:40'],
            'address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'address_details' => ['sometimes', 'nullable', 'string', 'max:255'],
            'birthdate' => ['sometimes', 'nullable', 'date', 'before:today'],
            'discount' => ['sometimes', 'nullable', 'string', 'max:40'],
            'referral_source' => ['sometimes', 'nullable', 'string', 'max:60'],
            'tags' => ['sometimes', 'nullable', 'array'],
            'tags.*' => ['string', 'max:40'],
            'internal_notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'wellness_plan' => ['sometimes', 'nullable', 'string', 'max:100'],
            'contacts' => ['sometimes', 'array'],
            'contacts.*.name' => ['required', 'string', 'max:100'],
            'contacts.*.phone' => ['nullable', 'string', 'max:40'],
            'contacts.*.email' => ['nullable', 'email', 'max:255'],
        ]);

        $client->update(collect($data)->except('contacts')->all());

        if (array_key_exists('contacts', $data)) {
            $client->contacts()->delete();
            $client->contacts()->createMany($data['contacts']);
        }

        return new ClientResource($client->load(['contacts', 'unpaidInvoices', 'patients']));
    }

    /** POST /api/clients/{client}/payments — applied to the oldest invoices first. */
    public function storePayment(Request $request, Client $client, PaymentService $payments): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'method' => ['required', 'string', 'max:40'],
        ]);

        $payment = $payments->receive($client, (float) $data['amount'], $data['method'], $request->user());

        return response()->json([
            'payment' => $payment,
            'client' => new ClientResource($client->fresh(['contacts', 'unpaidInvoices', 'patients'])),
        ], 201);
    }

    /** POST /api/clients/{client}/credit-notes */
    public function storeCreditNote(Request $request, Client $client, PaymentService $payments): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01', 'max:100000'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $note = $payments->issueCredit($client, (float) $data['amount'], $data['reason'] ?? null, $request->user());

        return response()->json([
            'credit_note' => $note,
            'client' => new ClientResource($client->fresh(['contacts', 'unpaidInvoices', 'patients'])),
        ], 201);
    }
}
