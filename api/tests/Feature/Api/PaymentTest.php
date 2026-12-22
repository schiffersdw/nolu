<?php

namespace Tests\Feature\Api;

use App\Models\Client;
use App\Models\Invoice;

class PaymentTest extends ApiTestCase
{
    public function test_payment_pays_oldest_invoice_first_and_keeps_the_rest_as_credit(): void
    {
        $user = $this->actingAsStaff();
        $client = Client::factory()->create(['clinic_id' => $user->clinic_id]);
        $old = Invoice::create(['clinic_id' => $user->clinic_id, 'client_id' => $client->id, 'number' => 'A-1', 'issued_on' => today()->subDays(30), 'total' => 100, 'balance' => 100]);
        $new = Invoice::create(['clinic_id' => $user->clinic_id, 'client_id' => $client->id, 'number' => 'A-2', 'issued_on' => today()->subDays(5), 'total' => 50, 'balance' => 50]);

        $this->postJson("/api/clients/{$client->id}/payments", ['amount' => 120, 'method' => 'Cash'])
            ->assertCreated()
            ->assertJsonPath('client.outstanding_balance', 30.0);

        $this->assertEquals(0, $old->fresh()->balance);
        $this->assertEquals(30, $new->fresh()->balance);

        $this->postJson("/api/clients/{$client->id}/payments", ['amount' => 40, 'method' => 'Cash'])->assertCreated();
        $this->assertEquals(0, $new->fresh()->balance);
        $this->assertEquals(10, $client->fresh()->credit);
    }
}
