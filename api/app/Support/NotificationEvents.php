<?php

namespace App\Support;

/**
 * Notification events shown in My profile → Notification preferences.
 * A null email default means that channel isn't offered for the event.
 */
final class NotificationEvents
{
    public const GROUPS = [
        'Appointments' => [
            'appointment.requested_by_client' => ['A new appointment was requested (by client)', true, true, false, false],
            'appointment.confirmed_by_client' => ['An appointment was confirmed (by client)', true, true, false, false],
            'appointment.reschedule_requested' => ['A reschedule was requested (by client)', true, true, false, false],
            'appointment.canceled_by_client' => ['An appointment was canceled (by client)', true, true, true, false],
            'appointment.created_by_clinic' => ['An appointment was created (by clinic)', true, null, false, null],
            'appointment.confirmed_by_clinic' => ['An appointment was confirmed (by clinic)', true, null, false, null],
            'appointment.rescheduled_by_clinic' => ['An appointment was rescheduled (by clinic)', true, null, false, null],
        ],
        'Records & results' => [
            'record.assigned' => ['A record was assigned to me', true, true, false, false],
            'record.lab_results' => ['Lab results arrived for my patient', true, true, true, false],
            'record.draft_24h' => ['A record was left in draft for 24 hours', true, false, false, false],
        ],
        'Billing' => [
            'billing.payment_received' => ['A payment was received', false, false, true, true],
            'billing.invoice_overdue' => ['An invoice became overdue', false, false, true, true],
        ],
        'Messages' => [
            'message.client_message' => ['A client sent a new message', true, false, true, false],
            'message.client_upload' => ['A client uploaded a file', true, false, false, false],
        ],
    ];

    /** @return array<string, array{0:string,1:bool,2:?bool,3:bool,4:?bool}> */
    public static function all(): array
    {
        return array_merge(...array_values(self::GROUPS));
    }
}
