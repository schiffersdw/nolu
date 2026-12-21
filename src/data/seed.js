// Fictional sample clinic. Every name, number and address here is made up.
const pad = (n) => String(n).padStart(2, '0');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

export const STAFF = [
  { id: 1, name: 'Dr. Maya Okafor', ini: 'MO', c: '#2f6fd6' },
  { id: 2, name: 'Dr. Lucas Brenner', ini: 'LB', c: '#7c5cc4' },
  { id: 3, name: 'Ana Ruiz, CVT', ini: 'AR', c: '#18885a' },
];
export const ROOMS = ['Exam 1', 'Exam 2', 'Surgery', 'Treatment'];
export const SERVICES = [
  ['Wellness exam', 68], ['Rabies vaccine (3 yr)', 32], ['FVRCP vaccine', 34], ['DHPP vaccine', 34], ['Heartworm test', 45],
  ['Fecal float', 38], ['Nail trim', 18], ['CBC + chemistry panel', 142], ['Radiographs (2 views)', 185], ['Dental cleaning', 420],
];
export const FORMS = ['New client intake', 'Surgical consent', 'Anesthesia consent', 'Euthanasia consent', 'Boarding agreement'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const VT = [
  { name: 'Consultation & exams', items: [['New client exam', 1], ['Wellness exam', 1], ['Sick visit', 1], ['Tech appointment', 0], ['Recheck', 1], ['Telemedicine', 1], ['Walk-in', 0], ['Quality of life consult', 1], ['Medication recheck', 1], ['Pre-op consult', 1]] },
  { name: 'Vaccinations', items: [['Vaccinations', 1], ['Puppy / kitten series', 1]] },
  { name: 'End of life', items: [['Euthanasia', 1], ['Cremation arrangement', 1]] },
  { name: 'Surgery', items: [['Spay', 1], ['Neuter', 1], ['Mass removal', 0]] },
  { name: 'Dental', items: [['Dental cleaning', 0], ['Extraction', 0]] },
  { name: 'Imaging & diagnostics', items: [['Radiology', 1], ['Ultrasound', 0], ['Lab work only', 1]] },
];

export function makeSeed() {
  return {
    seq: 500,
    notice: true,
    clinic: { name: 'Cedar Lane Animal Clinic', web: '', phone: '+1 503 555 0142', email: 'front@cedarlane.example', addr: '214 NW Harbor Ave, Portland, OR 97209', logo: '' },
    me: { first: 'Maya', last: 'Okafor', title: 'Dr.', email: 'maya.okafor@cedarlane.example', phone: '+1 503 555 0108', role: 'Veterinarian' },
    hours: [{ on: 0, f: '09:00', t: '13:00' }, { on: 1, f: '08:00', t: '18:00' }, { on: 1, f: '08:00', t: '18:00' }, { on: 1, f: '08:00', t: '18:00' }, { on: 1, f: '08:00', t: '18:00' }, { on: 1, f: '08:00', t: '17:00' }, { on: 1, f: '09:00', t: '13:00' }],
    myHours: [{ on: 0, f: '09:00', t: '13:00' }, { on: 1, f: '08:00', t: '17:00' }, { on: 1, f: '08:00', t: '17:00' }, { on: 0, f: '08:00', t: '17:00' }, { on: 1, f: '10:00', t: '18:00' }, { on: 1, f: '08:00', t: '15:00' }, { on: 0, f: '09:00', t: '13:00' }],
    vt: VT.map((c) => ({ name: c.name, items: c.items.map(([n, on]) => ({ n, on: !!on })) })),
    // row: [label, personalApp, personalEmail, clinicApp, clinicEmail]; null = channel not offered
    notifs: [
      { g: 'Appointments', rows: [['A new appointment was requested (by client)', 1, 1, 0, 0], ['An appointment was confirmed (by client)', 1, 1, 0, 0], ['A reschedule was requested (by client)', 1, 1, 0, 0], ['An appointment was canceled (by client)', 1, 1, 1, 0], ['An appointment was created (by clinic)', 1, null, 0, null], ['An appointment was confirmed (by clinic)', 1, null, 0, null], ['An appointment was rescheduled (by clinic)', 1, null, 0, null]] },
      { g: 'Records & results', rows: [['A record was assigned to me', 1, 1, 0, 0], ['Lab results arrived for my patient', 1, 1, 1, 0], ['A record was left in draft for 24 hours', 1, 0, 0, 0]] },
      { g: 'Billing', rows: [['A payment was received', 0, 0, 1, 1], ['An invoice became overdue', 0, 0, 1, 1]] },
      { g: 'Messages', rows: [['A client sent a new message', 1, 0, 1, 0], ['A client uploaded a file', 1, 0, 0, 0]] },
    ],
    bell: [
      { t: 'Lab results ready for Juniper (CBC + chemistry)', w: '12 min ago', r: 0 },
      { t: 'Priya Nandakumar requested an appointment for Saffron', w: '1 h ago', r: 0 },
      { t: 'Daniel Reyes viewed invoice INV-2041', w: '3 h ago', r: 1 },
      { t: 'Ana Ruiz completed “Restock FVRCP”', w: 'Yesterday', r: 1 },
    ],
    clients: [
      { id: 1, first: 'Daniel', last: 'Reyes', email: 'daniel.reyes@mail.example', phone: '+1 503 555 0187', phone2: '', addr: '1180 NW Everett St, Portland, OR 97209', addr2: 'Billing address', dob: '1987-03-14', disc: 'None', src: 'Referral', tags: ['Payment plan'], credit: 0, app: false, notes: 'Prefers text over calls. Agreed to a 3-month payment plan for the dental estimate.', co: [{ n: 'Lena Reyes', p: '+1 503 555 0190', e: 'lena.reyes@mail.example' }], inv: [{ no: 'INV-2041', d: day(-96), a: 248.1 }, { no: 'INV-2087', d: day(-41), a: 189.3 }, { no: 'INV-2133', d: day(-12), a: 175 }], well: 'Feline Adult Care (annual)' },
      { id: 2, first: 'Priya', last: 'Nandakumar', email: 'priya.n@mail.example', phone: '+1 503 555 0113', addr: '77 SE Ash St, Portland, OR 97214', tags: [], credit: 25, app: true, notes: '', co: [], inv: [], well: 'Canine Senior Plus' },
      { id: 3, first: 'Marcus', last: 'Holloway', email: 'mholloway@mail.example', phone: '+1 360 555 0148', addr: '4410 Main St, Vancouver, WA 98663', tags: ['VIP'], credit: 0, app: false, notes: 'Breeder; two litters per year.', co: [], inv: [{ no: 'INV-2140', d: day(-5), a: 85 }], well: '' },
      { id: 4, first: 'Elena', last: 'Sokolova', email: 'elena.s@mail.example', phone: '+1 503 555 0199', addr: '920 SW 6th Ave, Portland, OR 97204', tags: [], credit: 0, app: true, notes: '', co: [], inv: [], well: '' },
      { id: 5, first: 'Tomás', last: 'Herrera', email: 'tomas.h@mail.example', phone: '+1 971 555 0122', addr: '3302 N Williams Ave, Portland, OR 97227', tags: [], credit: 0, app: false, notes: 'Spanish-speaking household; send written instructions in Spanish.', co: [{ n: 'Rosa Herrera', p: '+1 971 555 0123', e: '' }], inv: [], well: '' },
      { id: 6, first: 'Grace', last: 'Whitfield', email: 'barn@whitfieldstables.example', phone: '+1 503 555 0170', addr: '18800 SW Farmington Rd, Beaverton, OR 97007', tags: ['Farm call'], credit: 0, app: false, notes: 'Gate code 4471.', co: [], inv: [], well: '' },
      { id: 7, first: 'Jun', last: 'Park', email: 'jun.park@mail.example', phone: '+1 503 555 0164', addr: '600 NE Couch St, Portland, OR 97232', tags: [], credit: 0, app: true, notes: '', co: [], inv: [], well: 'Puppy Start' },
    ],
    patients: [
      {
        id: 1, name: 'Juniper', species: 'Cat', breed: 'Maine Coon', sex: 'Male', repro: 'Neutered', dob: '2021-07-30', color: 'Brown mackerel tabby', client: 1, chip: '985141000123456', tagno: '', allergies: 'Chicken protein (suspected)', blood: 'A', alerts: ['Handle with care'], notes: 'Hides when stressed — towel wrap and Feliway in the room. Pre-visit gabapentin works well.', active: true, created: day(-420), last: day(-96),
        w: [[day(-660), 6.4], [day(-520), 6.9], [day(-400), 7.2], [day(-265), 7.0], [day(-96), 6.7], [day(-12), 6.5]],
        prev: [{ p: 'Annual wellness exam', i: 'Exam – wellness', a: day(-96), d: day(269) }, { p: 'Rabies 3-year', i: 'Rabies vaccine (3 yr)', a: day(-545), d: day(550) }, { p: 'FVRCP booster', i: 'FVRCP vaccine', a: day(-400), d: day(-35) }],
        meds: [{ n: 'Prednisolone 5 mg tablets', q: '10 tablets', d: day(-12), s: '½ tablet by mouth once daily for 10 days', st: 'Active', r: '0/0' }, { n: 'Gabapentin 100 mg capsules', q: '4 capsules', d: day(-96), s: '1 capsule 90 min before visits', st: 'Active', r: '1/2' }],
        diag: [{ n: 'CBC + chemistry panel', d: day(-12), r: 'Within normal limits' }, { n: 'Skin cytology', d: day(-12), r: 'Few cocci, no yeast' }],
        dx: [{ n: 'Allergic dermatitis (suspected)', d: day(-12) }, { n: 'Healthy — vaccines current', d: day(-96) }, { n: 'Mild dental tartar', d: day(-265) }],
        diets: [{ n: 'Hydrolyzed protein diet, dry', d: day(-12), s: 'Elimination trial, 8 weeks' }],
      },
      { id: 2, name: 'Clover', species: 'Rabbit', breed: 'Holland Lop', sex: 'Female', repro: 'Spayed', dob: '2023-03-02', color: 'Orange & white', client: 1, active: true, created: day(-300), last: day(-150) },
      { id: 3, name: 'Biscuit', species: 'Dog', breed: 'Beagle', sex: 'Male', repro: 'Neutered', dob: '2019-05-14', color: 'Tricolor', client: 2, chip: '900032000845512', active: true, created: day(-900), last: day(-1) },
      { id: 4, name: 'Saffron', species: 'Dog', breed: 'Golden Retriever', sex: 'Female', repro: 'Spayed', dob: '2015-11-02', color: 'Gold', client: 2, alerts: ['Senior — gentle lift'], active: true, created: day(-1500), last: day(-60) },
      { id: 5, name: 'Rocco', species: 'Dog', breed: 'Boxer', sex: 'Male', repro: 'Intact', dob: '2024-01-20', color: 'Brindle', client: 3, tagno: 'Rabies tag 48213', active: true, created: day(-640), last: day(-2) },
      { id: 6, name: 'Olive', species: 'Cat', breed: 'Domestic Shorthair', sex: 'Female', repro: 'Spayed', dob: '2020-09-09', color: 'Calico', client: 4, active: true, created: day(-1100), last: day(-1) },
      { id: 7, name: 'Ziggy', species: 'Dog', breed: 'Chihuahua', sex: 'Male', repro: 'Neutered', dob: '2016-02-11', color: 'Fawn', client: 5, alerts: ['Bites — muzzle'], active: true, created: day(-1300), last: day(-30) },
      { id: 8, name: 'Maple', species: 'Horse', breed: 'Quarter Horse', sex: 'Female', repro: 'Intact', dob: '2013-04-18', color: 'Sorrel', client: 6, active: true, created: day(-700), last: day(0) },
      { id: 9, name: 'Tofu', species: 'Cat', breed: 'Siamese', sex: 'Male', repro: 'Neutered', dob: '2022-06-25', color: 'Seal point', client: 7, active: true, created: day(-500), last: day(-200) },
      { id: 10, name: 'Nala', species: 'Dog', breed: 'Mixed breed', sex: 'Female', repro: 'Spayed', dob: '2021-12-01', color: 'Black & tan', client: 5, active: true, created: day(-380), last: day(-20) },
      { id: 11, name: 'Pip', species: 'Dog', breed: 'Labrador Retriever', sex: 'Male', repro: 'Neutered', dob: '2025-02-14', color: 'Yellow', client: 7, active: true, created: day(-9), last: day(-9) },
      { id: 12, name: 'Ember', species: 'Cat', breed: 'Domestic Shorthair', sex: 'Female', repro: 'Intact', dob: '2025-08-03', color: 'Tortoiseshell', client: 3, active: true, created: day(-4), last: '' },
      { id: 13, name: 'Barnaby', species: 'Dog', breed: 'Basset Hound', sex: 'Male', repro: 'Neutered', dob: '2011-03-03', color: 'Lemon & white', client: 4, active: false, created: day(-2600), last: day(-400) },
    ],
    appts: [
      { id: 1, pid: 3, staff: 1, room: 'Exam 1', visit: 'Wellness exam', svc: ['Wellness exam', 'DHPP vaccine'], status: 'Confirmed', d: day(0), f: '09:30', t: '10:00', msg: '' },
      { id: 2, pid: 5, staff: 2, room: 'Exam 2', visit: 'Pre-op consult', svc: ['CBC + chemistry panel'], status: 'Checked in', d: day(0), f: '11:15', t: '11:45', msg: '' },
      { id: 3, pid: 9, staff: 1, room: 'Exam 1', visit: 'Vaccinations', svc: ['FVRCP vaccine'], status: 'Confirmed', d: day(0), f: '14:00', t: '14:20', msg: '' },
      { id: 4, pid: 10, staff: 1, room: 'Exam 2', visit: 'Recheck', svc: [], status: 'Requested', d: day(0), f: '16:40', t: '17:10', msg: '' },
      { id: 5, pid: 12, staff: 1, room: 'Exam 1', visit: 'New client exam', svc: ['Wellness exam'], status: 'Confirmed', d: day(3), f: '10:00', t: '10:30', msg: '' },
    ],
    records: [
      { id: 318, pid: 3, type: 'Wellness exam', status: 'draft', d: day(0), vet: 1 },
      { id: 317, pid: 5, type: 'Pre-op consult', status: 'opened', d: day(0), vet: 2 },
      { id: 316, pid: 8, type: 'Hospitalization', status: 'closed', d: day(0), vet: 1 },
      { id: 315, pid: 6, type: 'Sick visit', status: 'closed', d: day(-1), vet: 1 },
      { id: 314, pid: 3, type: 'Vaccinations', status: 'closed', d: day(-1), vet: 3 },
      { id: 312, pid: 1, type: 'Sick visit', status: 'closed', d: day(-12), vet: 1 },
    ],
    tasks: [
      { id: 1, n: 'Give evening meds — Maple (ward)', d: day(-1), f: '18:35', t: '18:50', staff: 3, pid: 8 },
      { id: 2, n: 'Call Daniel Reyes about dental estimate', d: day(-1), f: '09:00', t: '09:15', staff: 1, pid: 1 },
      { id: 3, n: 'Approve Juniper gabapentin refill', d: day(-2), f: '12:00', t: '12:15', staff: 1, pid: 1 },
      { id: 4, n: 'Annual follow-up call — Olive', d: day(-3), f: '15:45', t: '16:00', staff: 3, pid: 6 },
      { id: 5, n: 'Order FVRCP vaccine (2 boxes)', d: day(-4), all: true, staff: 3 },
      { id: 6, n: 'Send Saffron senior panel reminder', d: day(-6), all: true, staff: 1, pid: 4 },
      { id: 7, n: 'Review Biscuit bloodwork', d: day(0), f: '11:00', t: '11:15', staff: 1, pid: 3 },
      { id: 8, n: 'Write discharge notes — Maple', d: day(0), f: '16:00', t: '16:30', staff: 1, pid: 8 },
      { id: 9, n: 'Confirm Rocco neuter pre-op fasting', d: day(1), f: '10:00', t: '10:10', staff: 3, pid: 5 },
      { id: 10, n: 'Team huddle', d: day(1), f: '08:15', t: '08:30', staff: 1 },
      { id: 11, n: 'Recheck call — Nala ear cytology', d: day(1), all: true, staff: 1, pid: 10 },
      { id: 12, n: 'Quarterly controlled-drug count', d: day(5), all: true, staff: 2 },
      { id: 13, n: 'Ember kitten series #2', d: day(18), all: true, staff: 3, pid: 12 },
      { id: 14, n: 'Renew DEA registration', d: day(40), all: true, staff: 1 },
    ],
  };
}
