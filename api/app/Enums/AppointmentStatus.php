<?php

namespace App\Enums;

enum AppointmentStatus: string
{
    case Requested = 'Requested';
    case Confirmed = 'Confirmed';
    case CheckedIn = 'Checked in';
    case Completed = 'Completed';
    case Canceled = 'Canceled';

    /** Statuses that still occupy the staff member's and room's time. */
    public static function blocking(): array
    {
        return [self::Requested->value, self::Confirmed->value, self::CheckedIn->value];
    }
}
