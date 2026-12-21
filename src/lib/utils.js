import { STAFF } from '../data/seed.js';

export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const us = (s) => { if (!s) return '-'; const [y, m, d] = s.split('-'); return `${m}-${d}-${y}`; };
export const t12 = (t) => {
  if (!t) return '';
  let [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(m)} ${ap}`;
};
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const round2 = (n) => Math.round(n * 100) / 100;

export const ageOf = (dob) => {
  const b = parse(dob), n = new Date();
  let y = n.getFullYear() - b.getFullYear(), m = n.getMonth() - b.getMonth(), d = n.getDate() - b.getDate();
  if (d < 0) { m--; d += 30; }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
};
export const ageTxt = (dob) => { const a = ageOf(dob); return a.y ? `${a.y} yr${a.y > 1 ? 's' : ''}, ${a.m} mo` : `${a.m} mo`; };
export const sexCode = (p) =>
  ({ Male: 'M', Female: 'F' }[p.sex] || 'U') +
  (p.repro === 'Neutered' || p.repro === 'Spayed' ? (p.sex === 'Female' ? '/S' : '/N') : '');
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const cname = (c) => (c ? `${c.first} ${c.last}` : '');
export const bal = (c) => (c ? (c.inv || []).reduce((s, i) => s + i.a, 0) : 0);
export const lastW = (p) => (p.w && p.w.length ? p.w[p.w.length - 1][1] : null);
export const isNew = (p) => (new Date() - parse(p.created)) / 864e5 <= 30;

export const findP = (db, id) => db.patients.find((p) => p.id === +id);
export const findC = (db, id) => db.clients.find((c) => c.id === +id);
export const staffOf = (id) => STAFF.find((s) => s.id === +id) || STAFF[0];
export const visitList = (db) => db.vt.flatMap((c) => c.items.filter((i) => i.on).map((i) => i.n));
export const nextId = (db) => ++db.seq;

export const tally = (L, f) => {
  const m = {};
  L.forEach((x) => { const k = f(x); m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
};

export const nowRounded = () => { const d = new Date(); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0); return d; };
export const dtLocal = (d) => `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** true when a datetime-local string falls outside the given weekly hours */
export const outsideHours = (hours, dt) => {
  if (!dt) return false;
  const d = new Date(dt);
  if (isNaN(d)) return false;
  const h = hours[d.getDay()];
  if (!h.on) return true;
  const mm = d.getHours() * 60 + d.getMinutes();
  return mm < toMin(h.f) || mm >= toMin(h.t);
};

export const toCSV = (db, L) => {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [
    ['ID', 'Patient', 'Species', 'Breed', 'Sex', 'Repro', 'DOB', 'Color', 'Microchip', 'Client', 'Phone', 'Email', 'Address', 'Created'].join(','),
    ...L.map((p) => {
      const c = findC(db, p.client);
      return ['NL-' + p.id, p.name, p.species, p.breed, p.sex, p.repro, us(p.dob), p.color, p.chip, cname(c), c.phone, c.email, c.addr, us(p.created)].map(q).join(',');
    }),
  ].join('\n');
};
