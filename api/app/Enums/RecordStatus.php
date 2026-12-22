<?php

namespace App\Enums;

enum RecordStatus: string
{
    case Draft = 'draft';
    case Opened = 'opened';
    case Closed = 'closed';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::Draft => $next === self::Opened,
            self::Opened => in_array($next, [self::Closed, self::Draft], true),
            self::Closed => $next === self::Opened, // reopen
        };
    }
}
