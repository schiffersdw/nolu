import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { ageOf, cname, day, findC, findP, iso } from '../lib/utils.js';
import { Icon, Opts, Tag } from '../components/ui.jsx';

const EMPTY_CLIENT = { first: '', last: '', email: '', phone: '', phone2: '', addr: '', addr2: '', dob: '', disc: 'None', src: '', tags: [] };
const EMPTY_PATIENT = { name: '', species: 'Dog', breed: '', cross: '', sex: 'Male', repro: 'Intact', color: '', chip: '', allergies: '', blood: '', notes: '', alerts: [], ay: '', am: '', ad: '', marks: '', ins: '', well: '' };
const BREEDS = ['Labrador Retriever', 'Golden Retriever', 'Beagle', 'Boxer', 'Chihuahua', 'Mixed breed', 'Domestic Shorthair', 'Maine Coon', 'Siamese', 'Ragdoll', 'Holland Lop', 'Quarter Horse'];

function initDraft(db, id, clientId) {
  const p = id ? findP(db, id) : null;
  const c = p ? findC(db, p.client) : clientId ? findC(db, clientId) : null;
  const a = p ? ageOf(p.dob) : null;
  return {
    pid: p ? p.id : null,
    cid: c ? c.id : 'new',
    c: c ? { ...EMPTY_CLIENT, ...c, tags: [...(c.tags || [])] } : { ...EMPTY_CLIENT },
    p: p ? { ...EMPTY_PATIENT, ...p, alerts: [...(p.alerts || [])], ay: a.y, am: a.m, ad: a.d, well: '' } : { ...EMPTY_PATIENT },
  };
}

export default function PatientEdit() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { db, update, say } = useStore();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [E, setE] = useState(() => initDraft(db, id, sp.get('client')));
  const [tagIn, setTagIn] = useState('');
  const [alertIn, setAlertIn] = useState('');

  const setC = (k) => (e) => setE((x) => ({ ...x, c: { ...x.c, [k]: e.target.value } }));
  const setP = (k) => (e) => setE((x) => ({ ...x, p: { ...x.p, [k]: e.target.value } }));
  const pickClient = (v) => {
    const c = v === 'new' ? null : findC(db, v);
    setE((x) => ({ ...x, cid: v === 'new' ? 'new' : +v, c: c ? { ...EMPTY_CLIENT, ...c, tags: [...(c.tags || [])] } : { ...EMPTY_CLIENT } }));
  };
  const addChip = (e, which) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = (which === 'c' ? tagIn : alertIn).trim();
    if (!v) return;
    if (which === 'c') { setE((x) => ({ ...x, c: { ...x.c, tags: [...x.c.tags, v] } })); setTagIn(''); }
    else { setE((x) => ({ ...x, p: { ...x.p, alerts: [...x.p.alerts, v] } })); setAlertIn(''); }
  };
  const rmChip = (which, i) =>
    setE((x) => (which === 'c' ? { ...x, c: { ...x.c, tags: x.c.tags.filter((_, j) => j !== i) } } : { ...x, p: { ...x.p, alerts: x.p.alerts.filter((_, j) => j !== i) } }));

  const goStep = (s) => {
    if (s === 2 && (!E.c.first.trim() || !E.c.last.trim())) { say('Client first and last name are required'); return; }
    setStep(s);
    window.scrollTo(0, 0);
  };

  const save = () => {
    const p = E.p;
    if (!p.name.trim()) { say('Patient name is required'); return; }
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - (+p.ay || 0));
    dob.setMonth(dob.getMonth() - (+p.am || 0));
    dob.setDate(dob.getDate() - (+p.ad || 0));
    const cdata = { first: E.c.first, last: E.c.last, email: E.c.email, phone: E.c.phone, phone2: E.c.phone2, addr: E.c.addr, addr2: E.c.addr2, dob: E.c.dob, disc: E.c.disc, src: E.c.src, tags: E.c.tags };
    const fields = { name: p.name.trim(), species: p.species, breed: p.breed || 'Unknown', cross: p.cross, sex: p.sex, repro: p.repro, dob: iso(dob), color: p.color, chip: p.chip, allergies: p.allergies, blood: p.blood, marks: p.marks, ins: p.ins, alerts: p.alerts, notes: p.notes };
    // Work out new ids up front so the updater stays pure
    let seq = db.seq;
    const cid = E.cid === 'new' ? ++seq : E.cid;
    const pid = E.pid ?? ++seq;
    update((d) => {
      d.seq = Math.max(d.seq, seq);
      if (E.cid === 'new') d.clients.push({ id: cid, ...cdata, credit: 0, app: false, notes: '', co: [], inv: [] });
      else Object.assign(findC(d, cid), cdata);
      if (p.well) findC(d, cid).well = p.well;
      if (E.pid) Object.assign(findP(d, pid), { ...fields, client: +cid });
      else d.patients.push({ id: pid, ...fields, client: +cid, active: true, created: day(0), last: '', w: [] });
    });
    say(`${fields.name} saved`);
    nav(`/patient/${pid}`);
  };

  const c = E.c, p = E.p;
  return (
    <section className="card">
      <div className="steps">
        <button className={`step ${step === 1 ? 'on' : ''}`} onClick={() => goStep(1)}><span className="n"><Icon n="user" /></span>Step 1: Client information</button>
        <button className={`step ${step === 2 ? 'on' : ''}`} onClick={() => goStep(2)}><span className="n"><Icon n="paw" /></span>Step 2: Patient information</button>
      </div>
      <h2 style={{ marginBottom: 16 }}>{E.pid ? 'Edit patient' : 'Add patient'}</h2>

      {step === 1 ? (
        <div className="grid2">
          {!E.pid && (
            <label className="f full">Client
              <select value={E.cid} onChange={(e) => pickClient(e.target.value)}>
                <Opts list={[['new', '+ New client'], ...db.clients.map((x) => [x.id, `${cname(x)} · ${x.phone}`])]} />
              </select>
            </label>
          )}
          <div className="full lbl" style={{ margin: 0 }}>{E.cid !== 'new' ? 'Existing client' : 'New client'}</div>
          <label className="f">First name<input type="text" value={c.first} onChange={setC('first')} required /></label>
          <label className="f">Last name<input type="text" value={c.last} onChange={setC('last')} required /></label>
          <label className="f">Email<input type="email" value={c.email} onChange={setC('email')} /></label>
          <label className="f">Phone<input type="tel" value={c.phone} onChange={setC('phone')} placeholder="+1" /></label>
          <label className="f">Address<input type="text" value={c.addr} onChange={setC('addr')} /></label>
          <label className="f">Address details <span className="opt">(optional)</span><input type="text" value={c.addr2 || ''} onChange={setC('addr2')} /></label>
          <label className="f">Secondary phone <span className="opt">(optional)</span><input type="tel" value={c.phone2 || ''} onChange={setC('phone2')} /></label>
          <label className="f">Birthdate <span className="opt">(optional)</span><input type="date" value={c.dob || ''} onChange={setC('dob')} /></label>
          <label className="f">Discount <span className="opt">(optional)</span><select value={c.disc} onChange={setC('disc')}><Opts list={['None', 'Staff 20%', 'Senior 10%', 'Rescue 15%', 'Multi-pet 5%']} /></select></label>
          <label className="f">How did you hear about us? <span className="opt">(optional)</span><select value={c.src || ''} onChange={setC('src')}><Opts list={[['', 'Select'], 'Google search', 'Referral', 'Social media', 'Drive-by', 'Shelter / rescue']} /></select></label>
          <div className="full">
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Client tags <span className="opt">(optional)</span></div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {c.tags.map((t, i) => <Tag key={t + i} kind="t-client" onRemove={() => rmChip('c', i)}>{t}</Tag>)}
              <input type="text" value={tagIn} onChange={(e) => setTagIn(e.target.value)} onKeyDown={(e) => addChip(e, 'c')} placeholder="Add tag, press Enter" style={{ maxWidth: 220, minHeight: 34 }} aria-label="New client tag" />
            </div>
          </div>
          <div className="full" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn pri" onClick={() => goStep(2)}>Next: patient <Icon n="chev" /></button>
          </div>
        </div>
      ) : (
        <div className="grid2">
          <label className="f">Patient name<input type="text" value={p.name} onChange={setP('name')} required /></label>
          <label className="f">Species<select value={p.species} onChange={setP('species')}><Opts list={['Dog', 'Cat', 'Rabbit', 'Horse', 'Bird', 'Reptile', 'Other']} /></select></label>
          <label className="f">Breed<input type="text" value={p.breed} onChange={setP('breed')} list="breeds" /></label>
          <label className="f">Crossbreed <span className="opt">(optional)</span><input type="text" value={p.cross || ''} onChange={setP('cross')} /></label>
          <label className="f">Sex<select value={p.sex} onChange={setP('sex')}><Opts list={['Male', 'Female', 'Unknown']} /></select></label>
          <label className="f">Reproductive status<select value={p.repro} onChange={setP('repro')}><Opts list={['Intact', 'Neutered', 'Spayed', 'Unknown']} /></select></label>
          <div className="f" style={{ fontSize: 13, fontWeight: 600 }}>Age
            <div className="agebox">
              <label><input type="number" min="0" value={p.ay} onChange={setP('ay')} aria-label="Years" /><span>yrs</span></label>
              <label><input type="number" min="0" max="11" value={p.am} onChange={setP('am')} aria-label="Months" /><span>mo</span></label>
              <label><input type="number" min="0" max="30" value={p.ad} onChange={setP('ad')} aria-label="Days" /><span>days</span></label>
            </div>
          </div>
          <label className="f">Color<input type="text" value={p.color || ''} onChange={setP('color')} /></label>
          <label className="f">Microchip ID <span className="opt">(optional)</span><input type="text" inputMode="numeric" value={p.chip || ''} onChange={setP('chip')} /></label>
          <label className="f">Allergies <span className="opt">(optional)</span><input type="text" value={p.allergies || ''} onChange={setP('allergies')} /></label>
          <label className="f">Blood type <span className="opt">(optional)</span><select value={p.blood || ''} onChange={setP('blood')}><Opts list={[['', 'Select'], 'A', 'B', 'AB', 'DEA 1.1+', 'DEA 1.1−']} /></select></label>
          <label className="f">Distinctive marks <span className="opt">(optional)</span><input type="text" value={p.marks || ''} onChange={setP('marks')} /></label>
          <label className="f">Insurance number <span className="opt">(optional)</span><input type="text" value={p.ins || ''} onChange={setP('ins')} /></label>
          <label className="f">Wellness plan <span className="opt">(optional)</span><select value={p.well} onChange={setP('well')}><Opts list={[['', 'None'], 'Puppy Start', 'Feline Adult Care (annual)', 'Canine Senior Plus']} /></select></label>
          <div className="full">
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Patient alerts <span className="opt">(optional)</span></div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {p.alerts.map((t, i) => <Tag key={t + i} kind="t-alert" onRemove={() => rmChip('p', i)}>{t}</Tag>)}
              <input type="text" value={alertIn} onChange={(e) => setAlertIn(e.target.value)} onKeyDown={(e) => addChip(e, 'p')} placeholder="Add alert, press Enter" style={{ maxWidth: 220, minHeight: 34 }} aria-label="New patient alert" />
            </div>
          </div>
          <label className="f full">Internal notes <span className="chip">Always private</span><textarea value={p.notes || ''} onChange={setP('notes')} /></label>
          <div className="full" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <button className="btn" onClick={() => goStep(1)}>Back</button>
            <button className="btn pri" onClick={save}><Icon n="check" />Save</button>
          </div>
          <datalist id="breeds">{BREEDS.map((b) => <option key={b} value={b} />)}</datalist>
        </div>
      )}
    </section>
  );
}
