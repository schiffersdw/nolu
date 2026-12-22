<?php

namespace App\Enums;

enum Role: string
{
    case Veterinarian = 'veterinarian';
    case Technician = 'technician';
    case Receptionist = 'receptionist';
    case PracticeManager = 'practice_manager';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Veterinarian => 'Veterinarian',
            self::Technician => 'Technician',
            self::Receptionist => 'Receptionist',
            self::PracticeManager => 'Practice manager',
            self::Admin => 'Admin',
        };
    }

    /** Can change clinic-wide settings (profile, hours, visit types). */
    public function canManageClinic(): bool
    {
        return in_array($this, [self::PracticeManager, self::Admin], true);
    }

    /** Can open and close medical records. */
    public function isClinician(): bool
    {
        return in_array($this, [self::Veterinarian, self::Admin], true);
    }
}
