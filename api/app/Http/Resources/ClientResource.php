<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Client */
class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'phone_secondary' => $this->phone_secondary,
            'address' => $this->address,
            'address_details' => $this->address_details,
            'birthdate' => $this->birthdate?->toDateString(),
            'discount' => $this->discount,
            'referral_source' => $this->referral_source,
            'tags' => $this->tags ?? [],
            'credit' => (float) $this->credit,
            'app_installed' => $this->app_installed,
            'internal_notes' => $this->internal_notes,
            'wellness_plan' => $this->wellness_plan,
            'outstanding_balance' => $this->when(
                $this->relationLoaded('unpaidInvoices') || isset($this->invoices_sum_balance),
                fn () => round((float) ($this->invoices_sum_balance ?? $this->unpaidInvoices->sum('balance')), 2)
            ),
            'client_since' => $this->created_at?->toDateString(),
            'contacts' => $this->whenLoaded('contacts', fn () => $this->contacts->map->only(['id', 'name', 'phone', 'email'])),
            'unpaid_invoices' => $this->whenLoaded('unpaidInvoices', fn () => $this->unpaidInvoices->map(fn ($i) => [
                'id' => $i->id, 'number' => $i->number, 'issued_on' => $i->issued_on?->toDateString(), 'total' => (float) $i->total, 'balance' => (float) $i->balance,
            ])),
            'patients' => $this->whenLoaded('patients', fn () => $this->patients->map->only(['id', 'name', 'species', 'breed', 'is_active'])),
        ];
    }
}
