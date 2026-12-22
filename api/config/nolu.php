<?php

return [
    // Public booking pages live at {booking_base_url}/{clinic-slug}
    'booking_base_url' => env('NOLU_BOOKING_URL', 'https://book.nolu.example'),

    // Origins allowed to call the API from a browser (the React app)
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    // How long a record counts as "recent" on Home and in the Add record prompt
    'recent_record_days' => 2,

    // Patients created within this many days show under New patients
    'new_patient_days' => 30,

    // Documents that can be attached to an appointment
    'forms' => ['New client intake', 'Surgical consent', 'Anesthesia consent', 'Euthanasia consent', 'Boarding agreement'],
];
