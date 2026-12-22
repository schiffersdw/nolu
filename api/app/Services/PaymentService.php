<?php

namespace App\Services;

use App\Models\Client;
use App\Models\CreditNote;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    /**
     * Record a payment and apply it to the client's unpaid invoices,
     * oldest first. Any amount left over is added to the client's credit.
     */
    public function receive(Client $client, float $amount, string $method, ?User $by = null): Payment
    {
        return DB::transaction(function () use ($client, $amount, $method, $by) {
            $client = Client::query()->lockForUpdate()->findOrFail($client->id);

            $payment = Payment::create([
                'clinic_id' => $client->clinic_id,
                'client_id' => $client->id,
                'received_by' => $by?->id,
                'amount' => $amount,
                'method' => $method,
            ]);

            $left = round($amount, 2);
            foreach ($client->unpaidInvoices()->lockForUpdate()->get() as $invoice) {
                if ($left <= 0) {
                    break;
                }
                $applied = round(min($left, (float) $invoice->balance), 2);
                $invoice->balance = round((float) $invoice->balance - $applied, 2);
                $invoice->save();
                $payment->invoices()->attach($invoice->id, ['amount' => $applied]);
                $left = round($left - $applied, 2);
            }

            if ($left > 0) {
                $client->credit = round((float) $client->credit + $left, 2);
                $client->save();
                $payment->credited_amount = $left;
                $payment->save();
            }

            return $payment->load('invoices');
        });
    }

    public function issueCredit(Client $client, float $amount, ?string $reason, ?User $by = null): CreditNote
    {
        return DB::transaction(function () use ($client, $amount, $reason, $by) {
            $client->credit = round((float) $client->credit + $amount, 2);
            $client->save();

            return CreditNote::create([
                'clinic_id' => $client->clinic_id,
                'client_id' => $client->id,
                'issued_by' => $by?->id,
                'amount' => $amount,
                'reason' => $reason,
            ]);
        });
    }
}
