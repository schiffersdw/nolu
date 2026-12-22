<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\BusinessHour;
use Carbon\CarbonInterface;

class ScheduleService
{
    /**
     * Problems that block a booking: the staff member or the room is
     * already taken in that window. Returns field => message.
     *
     * @return array<string, string>
     */
    public function conflicts(int $clinicId, int $staffId, ?int $roomId, CarbonInterface $start, CarbonInterface $end, ?int $ignoreId = null): array
    {
        $base = fn () => Appointment::query()
            ->where('clinic_id', $clinicId)
            ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
            ->overlapping($start, $end);

        $errors = [];
        if ($base()->where('user_id', $staffId)->exists()) {
            $errors['user_id'] = 'This staff member already has an appointment at that time.';
        }
        if ($roomId && $base()->where('room_id', $roomId)->exists()) {
            $errors['room_id'] = 'This room is already booked at that time.';
        }

        return $errors;
    }

    /**
     * Soft warnings: the slot falls outside clinic hours or the staff
     * member's own hours. Bookings are still allowed.
     *
     * @return list<string>
     */
    public function warnings(int $clinicId, int $staffId, CarbonInterface $start, CarbonInterface $end): array
    {
        $warnings = [];
        if (! $this->withinHours($clinicId, null, $start, $end)) {
            $warnings[] = 'Outside business hours';
        }
        if (! $this->withinHours($clinicId, $staffId, $start, $end, true)) {
            $warnings[] = "Outside the staff member's hours";
        }

        return $warnings;
    }

    private function withinHours(int $clinicId, ?int $userId, CarbonInterface $start, CarbonInterface $end, bool $missingIsOk = false): bool
    {
        $hours = BusinessHour::query()
            ->where('clinic_id', $clinicId)
            ->where('user_id', $userId)
            ->where('weekday', $start->dayOfWeek)
            ->first();

        if (! $hours) {
            return $missingIsOk;
        }
        if (! $hours->is_open || ! $start->isSameDay($end)) {
            return false;
        }

        $from = substr((string) $hours->opens_at, 0, 5);
        $to = substr((string) $hours->closes_at, 0, 5);

        return $start->format('H:i') >= $from && $end->format('H:i') <= $to;
    }
}
