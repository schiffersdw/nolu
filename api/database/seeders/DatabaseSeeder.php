<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\Appointment;
use App\Models\BusinessHour;
use App\Models\Client;
use App\Models\Clinic;
use App\Models\Invoice;
use App\Models\MedicalRecord;
use App\Models\Patient;
use App\Models\Room;
use App\Models\Service;
use App\Models\Task;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\VisitType;
use App\Models\VisitTypeCategory;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Fictional sample data matching the React prototype.
 * Every login uses the password "password" — change them before any real use.
 */
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    private Clinic $clinic;

    /** @var array<string, User> */
    private array $staff = [];

    /** @var array<string, int> */
    private array $visit = [];

    public function run(): void
    {
        $this->clinic = Clinic::create([
            'name' => 'Cedar Lane Animal Clinic', 'slug' => 'cedar-lane-animal-clinic',
            'phone' => '+1 503 555 0142', 'email' => 'front@cedarlane.example',
            'address' => '214 NW Harbor Ave, Portland, OR 97209',
        ]);

        $this->seedStaff();
        $this->seedSetup();
        $clients = $this->seedClients();
        $patients = $this->seedPatients($clients);
        $this->seedJuniperHistory($patients['Juniper']);
        $this->seedScheduling($patients);
        $this->seedSecondClinic();
    }

    private function day(int $offset): string
    {
        return today()->addDays($offset)->toDateString();
    }

    private function seedStaff(): void
    {
        $people = [
            'maya' => ['Dr.', 'Maya', 'Okafor', Role::Admin, 'maya.okafor@cedarlane.example', '#2f6fd6'],
            'lucas' => ['Dr.', 'Lucas', 'Brenner', Role::Veterinarian, 'lucas.brenner@cedarlane.example', '#7c5cc4'],
            'ana' => [null, 'Ana', 'Ruiz', Role::Technician, 'ana.ruiz@cedarlane.example', '#18885a'],
            'jess' => [null, 'Jess', 'Park', Role::Receptionist, 'front.desk@cedarlane.example', '#c2367a'],
        ];
        foreach ($people as $key => [$title, $first, $last, $role, $email, $color]) {
            $this->staff[$key] = User::create([
                'clinic_id' => $this->clinic->id, 'title' => $title, 'first_name' => $first, 'last_name' => $last,
                'role' => $role, 'email' => $email, 'color' => $color, 'password' => 'password',
            ]);
        }
    }

    private function seedSetup(): void
    {
        $cid = $this->clinic->id;

        foreach (['Exam 1', 'Exam 2', 'Surgery', 'Treatment'] as $i => $name) {
            Room::create(['clinic_id' => $cid, 'name' => $name, 'position' => $i]);
        }

        foreach ([['Wellness exam', 68], ['Rabies vaccine (3 yr)', 32], ['FVRCP vaccine', 34], ['DHPP vaccine', 34], ['Heartworm test', 45],
            ['Fecal float', 38], ['Nail trim', 18], ['CBC + chemistry panel', 142], ['Radiographs (2 views)', 185], ['Dental cleaning', 420]] as [$name, $price]) {
            Service::create(['clinic_id' => $cid, 'name' => $name, 'price' => $price]);
        }

        $categories = [
            'Consultation & exams' => ['New client exam' => 1, 'Wellness exam' => 1, 'Sick visit' => 1, 'Tech appointment' => 0, 'Recheck' => 1, 'Telemedicine' => 1, 'Walk-in' => 0, 'Quality of life consult' => 1, 'Medication recheck' => 1, 'Pre-op consult' => 1],
            'Vaccinations' => ['Vaccinations' => 1, 'Puppy / kitten series' => 1],
            'End of life' => ['Euthanasia' => 1, 'Cremation arrangement' => 1],
            'Surgery' => ['Spay' => 1, 'Neuter' => 1, 'Mass removal' => 0],
            'Dental' => ['Dental cleaning' => 0, 'Extraction' => 0],
            'Imaging & diagnostics' => ['Radiology' => 1, 'Ultrasound' => 0, 'Lab work only' => 1],
        ];
        $pos = 0;
        foreach ($categories as $catName => $types) {
            $cat = VisitTypeCategory::create(['clinic_id' => $cid, 'name' => $catName, 'position' => $pos++]);
            foreach ($types as $name => $active) {
                $this->visit[$name] = VisitType::create([
                    'clinic_id' => $cid, 'visit_type_category_id' => $cat->id, 'name' => $name, 'is_active' => (bool) $active, 'position' => $pos++,
                ])->id;
            }
        }
        foreach ($this->staff as $user) {
            $user->visitTypes()->sync(VisitType::withoutGlobalScopes()->where('clinic_id', $cid)->where('is_active', true)->pluck('id'));
        }

        // Clinic hours (Sun closed, Mon–Thu 8–18, Fri 8–17, Sat 9–13) and Dr. Okafor's own hours
        $clinicHours = [[0, '09:00', '13:00'], [1, '08:00', '18:00'], [1, '08:00', '18:00'], [1, '08:00', '18:00'], [1, '08:00', '18:00'], [1, '08:00', '17:00'], [1, '09:00', '13:00']];
        $mayaHours = [[0, '09:00', '13:00'], [1, '08:00', '17:00'], [1, '08:00', '17:00'], [0, '08:00', '17:00'], [1, '10:00', '18:00'], [1, '08:00', '15:00'], [0, '09:00', '13:00']];
        foreach ([[null, $clinicHours], [$this->staff['maya']->id, $mayaHours]] as [$userId, $week]) {
            foreach ($week as $weekday => [$open, $from, $to]) {
                BusinessHour::create(['clinic_id' => $cid, 'user_id' => $userId, 'weekday' => $weekday, 'is_open' => (bool) $open, 'opens_at' => $from, 'closes_at' => $to]);
            }
        }

        foreach ([['Lab results ready for Juniper (CBC + chemistry)', null], ['Priya Nandakumar requested an appointment for Saffron', null],
            ['Daniel Reyes viewed invoice INV-2041', now()], ['Ana Ruiz completed “Restock FVRCP”', now()]] as [$msg, $read]) {
            UserNotification::create(['user_id' => $this->staff['maya']->id, 'message' => $msg, 'read_at' => $read]);
        }
    }

    /** @return array<string, Client> */
    private function seedClients(): array
    {
        $rows = [
            'reyes' => ['Daniel', 'Reyes', 'daniel.reyes@mail.example', '+1 503 555 0187', '1180 NW Everett St, Portland, OR 97209', ['Payment plan'], 0, false, 'Prefers text over calls. Agreed to a 3-month payment plan for the dental estimate.', 'Feline Adult Care (annual)'],
            'nandakumar' => ['Priya', 'Nandakumar', 'priya.n@mail.example', '+1 503 555 0113', '77 SE Ash St, Portland, OR 97214', [], 25, true, null, 'Canine Senior Plus'],
            'holloway' => ['Marcus', 'Holloway', 'mholloway@mail.example', '+1 360 555 0148', '4410 Main St, Vancouver, WA 98663', ['VIP'], 0, false, 'Breeder; two litters per year.', null],
            'sokolova' => ['Elena', 'Sokolova', 'elena.s@mail.example', '+1 503 555 0199', '920 SW 6th Ave, Portland, OR 97204', [], 0, true, null, null],
            'herrera' => ['Tomás', 'Herrera', 'tomas.h@mail.example', '+1 971 555 0122', '3302 N Williams Ave, Portland, OR 97227', [], 0, false, 'Spanish-speaking household; send written instructions in Spanish.', null],
            'whitfield' => ['Grace', 'Whitfield', 'barn@whitfieldstables.example', '+1 503 555 0170', '18800 SW Farmington Rd, Beaverton, OR 97007', ['Farm call'], 0, false, 'Gate code 4471.', null],
            'park' => ['Jun', 'Park', 'jun.park@mail.example', '+1 503 555 0164', '600 NE Couch St, Portland, OR 97232', [], 0, true, null, 'Puppy Start'],
        ];
        $clients = [];
        foreach ($rows as $key => [$first, $last, $email, $phone, $addr, $tags, $credit, $app, $notes, $plan]) {
            $clients[$key] = Client::create([
                'clinic_id' => $this->clinic->id, 'first_name' => $first, 'last_name' => $last, 'email' => $email, 'phone' => $phone,
                'address' => $addr, 'tags' => $tags, 'credit' => $credit, 'app_installed' => $app, 'internal_notes' => $notes, 'wellness_plan' => $plan,
            ]);
        }
        $clients['reyes']->update(['address_details' => 'Billing address', 'birthdate' => '1987-03-14', 'referral_source' => 'Referral']);
        $clients['reyes']->contacts()->create(['name' => 'Lena Reyes', 'phone' => '+1 503 555 0190', 'email' => 'lena.reyes@mail.example']);
        $clients['herrera']->contacts()->create(['name' => 'Rosa Herrera', 'phone' => '+1 971 555 0123']);

        foreach ([['reyes', 'INV-2041', -96, 248.10], ['reyes', 'INV-2087', -41, 189.30], ['reyes', 'INV-2133', -12, 175.00], ['holloway', 'INV-2140', -5, 85.00]] as [$c, $no, $d, $amt]) {
            Invoice::create(['clinic_id' => $this->clinic->id, 'client_id' => $clients[$c]->id, 'number' => $no, 'issued_on' => $this->day($d), 'total' => $amt, 'balance' => $amt]);
        }

        return $clients;
    }

    /** @return array<string, Patient> */
    private function seedPatients(array $clients): array
    {
        $rows = [
            // name, owner, species, breed, sex, repro, dob, color, created (days ago), last visit, extra
            ['Juniper', 'reyes', 'Cat', 'Maine Coon', 'Male', 'Neutered', '2021-07-30', 'Brown mackerel tabby', 420, -96, ['microchip' => '985141000123456', 'allergies' => 'Chicken protein (suspected)', 'blood_type' => 'A', 'alerts' => ['Handle with care'], 'internal_notes' => 'Hides when stressed — towel wrap and Feliway in the room. Pre-visit gabapentin works well.']],
            ['Clover', 'reyes', 'Rabbit', 'Holland Lop', 'Female', 'Spayed', '2023-03-02', 'Orange & white', 300, -150, []],
            ['Biscuit', 'nandakumar', 'Dog', 'Beagle', 'Male', 'Neutered', '2019-05-14', 'Tricolor', 900, -1, ['microchip' => '900032000845512']],
            ['Saffron', 'nandakumar', 'Dog', 'Golden Retriever', 'Female', 'Spayed', '2015-11-02', 'Gold', 1500, -60, ['alerts' => ['Senior — gentle lift']]],
            ['Rocco', 'holloway', 'Dog', 'Boxer', 'Male', 'Intact', '2024-01-20', 'Brindle', 640, -2, ['tag_number' => 'Rabies tag 48213']],
            ['Olive', 'sokolova', 'Cat', 'Domestic Shorthair', 'Female', 'Spayed', '2020-09-09', 'Calico', 1100, -1, []],
            ['Ziggy', 'herrera', 'Dog', 'Chihuahua', 'Male', 'Neutered', '2016-02-11', 'Fawn', 1300, -30, ['alerts' => ['Bites — muzzle']]],
            ['Maple', 'whitfield', 'Horse', 'Quarter Horse', 'Female', 'Intact', '2013-04-18', 'Sorrel', 700, 0, []],
            ['Tofu', 'park', 'Cat', 'Siamese', 'Male', 'Neutered', '2022-06-25', 'Seal point', 500, -200, []],
            ['Nala', 'herrera', 'Dog', 'Mixed breed', 'Female', 'Spayed', '2021-12-01', 'Black & tan', 380, -20, []],
            ['Pip', 'park', 'Dog', 'Labrador Retriever', 'Male', 'Neutered', '2025-02-14', 'Yellow', 9, -9, []],
            ['Ember', 'holloway', 'Cat', 'Domestic Shorthair', 'Female', 'Intact', '2025-08-03', 'Tortoiseshell', 4, null, []],
            ['Barnaby', 'sokolova', 'Dog', 'Basset Hound', 'Male', 'Neutered', '2011-03-03', 'Lemon & white', 2600, -400, ['is_active' => false]],
        ];
        $patients = [];
        foreach ($rows as [$name, $owner, $species, $breed, $sex, $repro, $dob, $color, $createdAgo, $last, $extra]) {
            $p = new Patient(array_merge([
                'client_id' => $clients[$owner]->id, 'name' => $name, 'species' => $species, 'breed' => $breed, 'sex' => $sex,
                'reproductive_status' => $repro, 'date_of_birth' => $dob, 'color' => $color, 'alerts' => [],
                'last_visit_on' => $last === null ? null : $this->day($last), 'is_active' => true,
            ], $extra));
            $p->clinic_id = $this->clinic->id;
            $p->created_at = Carbon::now()->subDays($createdAgo);
            $p->save();
            $patients[$name] = $p;
        }

        return $patients;
    }

    private function seedJuniperHistory(Patient $p): void
    {
        foreach ([[-660, 6.4], [-520, 6.9], [-400, 7.2], [-265, 7.0], [-96, 6.7], [-12, 6.5]] as [$d, $kg]) {
            $p->weights()->create(['weight_kg' => $kg, 'measured_on' => $this->day($d)]);
        }
        $p->reminders()->createMany([
            ['protocol' => 'Annual wellness exam', 'item' => 'Exam – wellness', 'administered_on' => $this->day(-96), 'due_on' => $this->day(269)],
            ['protocol' => 'Rabies 3-year', 'item' => 'Rabies vaccine (3 yr)', 'administered_on' => $this->day(-545), 'due_on' => $this->day(550)],
            ['protocol' => 'FVRCP booster', 'item' => 'FVRCP vaccine', 'administered_on' => $this->day(-400), 'due_on' => $this->day(-35)],
        ]);
        $p->medications()->createMany([
            ['name' => 'Prednisolone 5 mg tablets', 'quantity' => '10 tablets', 'instructions' => '½ tablet by mouth once daily for 10 days', 'prescribed_on' => $this->day(-12), 'status' => 'Active'],
            ['name' => 'Gabapentin 100 mg capsules', 'quantity' => '4 capsules', 'instructions' => '1 capsule 90 min before visits', 'prescribed_on' => $this->day(-96), 'status' => 'Active', 'refills_used' => 1, 'refills_allowed' => 2],
        ]);
        $p->diagnostics()->createMany([
            ['name' => 'CBC + chemistry panel', 'performed_on' => $this->day(-12), 'result' => 'Within normal limits'],
            ['name' => 'Skin cytology', 'performed_on' => $this->day(-12), 'result' => 'Few cocci, no yeast'],
        ]);
        $p->diagnoses()->createMany([
            ['name' => 'Allergic dermatitis (suspected)', 'diagnosed_on' => $this->day(-12)],
            ['name' => 'Healthy — vaccines current', 'diagnosed_on' => $this->day(-96)],
            ['name' => 'Mild dental tartar', 'diagnosed_on' => $this->day(-265)],
        ]);
        $p->diets()->create(['name' => 'Hydrolyzed protein diet, dry', 'started_on' => $this->day(-12), 'notes' => 'Elimination trial, 8 weeks']);
    }

    private function seedScheduling(array $patients): void
    {
        $cid = $this->clinic->id;
        $room = Room::withoutGlobalScopes()->where('clinic_id', $cid)->pluck('id', 'name');
        $service = Service::withoutGlobalScopes()->where('clinic_id', $cid)->pluck('price', 'name');
        $serviceId = Service::withoutGlobalScopes()->where('clinic_id', $cid)->pluck('id', 'name');

        $appts = [
            ['Biscuit', 'maya', 'Exam 1', 'Wellness exam', 'Confirmed', 0, '09:30', '10:00', ['Wellness exam', 'DHPP vaccine']],
            ['Rocco', 'lucas', 'Exam 2', 'Pre-op consult', 'Checked in', 0, '11:15', '11:45', ['CBC + chemistry panel']],
            ['Tofu', 'maya', 'Exam 1', 'Vaccinations', 'Confirmed', 0, '14:00', '14:20', ['FVRCP vaccine']],
            ['Nala', 'maya', 'Exam 2', 'Recheck', 'Requested', 0, '16:40', '17:10', []],
            ['Ember', 'maya', 'Exam 1', 'New client exam', 'Confirmed', 3, '10:00', '10:30', ['Wellness exam']],
        ];
        foreach ($appts as [$pet, $staff, $r, $visit, $status, $d, $from, $to, $services]) {
            $a = Appointment::create([
                'clinic_id' => $cid, 'patient_id' => $patients[$pet]->id, 'user_id' => $this->staff[$staff]->id, 'room_id' => $room[$r],
                'visit_type_id' => $this->visit[$visit], 'status' => $status,
                'starts_at' => $this->day($d).' '.$from, 'ends_at' => $this->day($d).' '.$to,
            ]);
            $a->services()->sync(collect($services)->mapWithKeys(fn ($s) => [$serviceId[$s] => ['price' => $service[$s]]])->all());
        }

        foreach ([[318, 'Biscuit', 'Wellness exam', 'draft', 0, 'maya'], [317, 'Rocco', 'Pre-op consult', 'opened', 0, 'lucas'],
            [316, 'Maple', 'Hospitalization', 'closed', 0, 'maya'], [315, 'Olive', 'Sick visit', 'closed', -1, 'maya'],
            [314, 'Biscuit', 'Vaccinations', 'closed', -1, 'ana'], [312, 'Juniper', 'Sick visit', 'closed', -12, 'maya']] as [$id, $pet, $type, $status, $d, $vet]) {
            MedicalRecord::create([
                'id' => $id, 'clinic_id' => $cid, 'patient_id' => $patients[$pet]->id, 'user_id' => $this->staff[$vet]->id,
                'type' => $type, 'status' => $status, 'record_date' => $this->day($d), 'closed_at' => $status === 'closed' ? now() : null,
            ]);
        }

        $tasks = [
            ['Give evening meds — Maple (ward)', -1, '18:35', '18:50', 'ana', 'Maple'],
            ['Call Daniel Reyes about dental estimate', -1, '09:00', '09:15', 'maya', 'Juniper'],
            ['Approve Juniper gabapentin refill', -2, '12:00', '12:15', 'maya', 'Juniper'],
            ['Annual follow-up call — Olive', -3, '15:45', '16:00', 'ana', 'Olive'],
            ['Order FVRCP vaccine (2 boxes)', -4, null, null, 'ana', null],
            ['Send Saffron senior panel reminder', -6, null, null, 'maya', 'Saffron'],
            ['Review Biscuit bloodwork', 0, '11:00', '11:15', 'maya', 'Biscuit'],
            ['Write discharge notes — Maple', 0, '16:00', '16:30', 'maya', 'Maple'],
            ['Confirm Rocco neuter pre-op fasting', 1, '10:00', '10:10', 'ana', 'Rocco'],
            ['Team huddle', 1, '08:15', '08:30', 'maya', null],
            ['Recheck call — Nala ear cytology', 1, null, null, 'maya', 'Nala'],
            ['Quarterly controlled-drug count', 5, null, null, 'lucas', null],
            ['Ember kitten series #2', 18, null, null, 'ana', 'Ember'],
            ['Renew DEA registration', 40, null, null, 'maya', null],
        ];
        foreach ($tasks as [$name, $d, $from, $to, $who, $pet]) {
            Task::create([
                'clinic_id' => $cid, 'user_id' => $this->staff[$who]->id, 'created_by' => $this->staff['maya']->id,
                'patient_id' => $pet ? $patients[$pet]->id : null, 'name' => $name, 'starts_on' => $this->day($d),
                'all_day' => $from === null, 'start_time' => $from, 'end_time' => $to,
            ]);
        }
    }

    /** A second, unrelated clinic so clinic separation can be checked by hand. */
    private function seedSecondClinic(): void
    {
        $other = Clinic::create(['name' => 'Harbor View Pet Hospital', 'slug' => 'harbor-view-pet-hospital', 'email' => 'hello@harborview.example']);
        User::create([
            'clinic_id' => $other->id, 'title' => 'Dr.', 'first_name' => 'Sam', 'last_name' => 'Lindqvist', 'role' => Role::Admin,
            'email' => 'sam@harborview.example', 'password' => 'password',
        ]);
        $client = Client::create(['clinic_id' => $other->id, 'first_name' => 'Ivy', 'last_name' => 'Moreno', 'phone' => '+1 206 555 0111']);
        $pet = new Patient(['client_id' => $client->id, 'name' => 'Pepper', 'species' => 'Dog', 'breed' => 'Corgi', 'sex' => 'Female', 'reproductive_status' => 'Spayed', 'date_of_birth' => '2020-05-05']);
        $pet->clinic_id = $other->id;
        $pet->save();
    }
}
