import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { FORMS, ROOMS, SERVICES, STAFF } from '../data/seed.js';
import { ageTxt, bal, cname, day, dtLocal, findC, findP, money, nowRounded, outsideHours, sexCode, us, visitList } from '../lib/utils.js';
import { Icon, Menu, Opts, Pav, Tag } from '../components/ui.jsx';

export function patientMatches(db, q, limit = 6) {
  q = q.trim().toLowerCase();
  if (!q) return [];
  return db.patients
    .filter((p) => p.active && (() => { const c = findC(db, p.client); return [p.name, cname(c), c.email, c.phone, p.chip, 'nl-' + p.id].join(' ').toLowerCase().includes(q); })())
    .slice(0, limit);
}

export function ResultList({ q, results, onPick }) {
  const { db } = useStore();
  if (!q.trim()) return <div className="muted sm" style={{ padding: 6 }}>Try “Reyes”, “Juniper”, “555 01” or “NL-3”.</div>;
  if (!results.length) return <div className="muted sm" style={{ padding: 6 }}>No match. Use “Switch to quick appointment” for a new client.</div>;
  return results.map((p) => {
    const c = findC(db, p.client);
    return (
      <button key={p.id} className="res" onClick={() => onPick(p.id)}>
        <Pav p={p} />
        <div><b>{p.name}</b> <span className="muted sm">{p.species} · {p.breed}</span><div className="muted sm">{cname(c)} · {c.phone}</div></div>
      </button>
    );
  });
}

export default function AppointmentModal({ initialPid, onClose }) {
  const { db, update, say } = useStore();
  const [f, setF] = useState(() => {
    const from = nowRounded();
    return { pid: initialPid ?? null, q: '', quick: false, room: '', staff: 1, visit: '', status: 'Confirmed', svc: [], from: dtLocal(from), to: dtLocal(new Date(from.getTime() + 30 * 6e4)), rec: '', forms: [], msg: '', qf: '', ql: '', qp: '', qn: '', qs: 'Dog' };
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const results = useMemo(() => patientMatches(db, f.q), [db, f.q]);
  const p = f.pid ? findP(db, f.pid) : null;
  const c = p ? findC(db, p.client) : null;
  const est = f.svc.reduce((s, n) => s + (SERVICES.find((x) => x[0] === n) || [0, 0])[1], 0);
  const visits = visitList(db);

  const setFrom = (v) => setF((x) => {
    const next = { ...x, from: v };
    if (!(new Date(x.to) > new Date(v))) next.to = dtLocal(new Date(new Date(v).getTime() + 30 * 6e4));
    return next;
  });
  const pick = (id) => {
    const pp = findP(db, id);
    const dueSoon = (pp.prev || []).some((x) => x.d < day(30));
    setF((x) => ({ ...x, pid: id, visit: x.visit || (dueSoon && visits.includes('Vaccinations') ? 'Vaccinations' : '') }));
  };
  const toggleSvc = (n) => setF((x) => ({ ...x, svc: x.svc.includes(n) ? x.svc.filter((s) => s !== n) : [...x.svc, n] }));

  const save = () => {
    if (f.quick && (!f.qf.trim() || !f.qn.trim())) return setErr('Add at least the client first name and pet name.');
    if (!f.quick && !f.pid) return setErr('Select a patient first.');
    if (!f.visit) return setErr('Pick a visit type.');
    if (f.to <= f.from) return setErr('End time must be after start.');
    let seq = db.seq;
    const cid = f.quick ? ++seq : null;
    const pid = f.quick ? ++seq : f.pid;
    const aid = ++seq;
    const [d, from] = f.from.split('T');
    const to = f.to.split('T')[1];
    update((x) => {
      x.seq = Math.max(x.seq, seq);
      if (f.quick) {
        x.clients.push({ id: cid, first: f.qf.trim(), last: f.ql.trim(), email: '', phone: f.qp, addr: '', tags: ['Incomplete profile'], credit: 0, app: false, notes: '', co: [], inv: [] });
        x.patients.push({ id: pid, name: f.qn.trim(), species: f.qs, breed: 'Unknown', sex: 'Unknown', repro: 'Unknown', dob: day(-365), color: '', client: cid, active: true, created: day(0), last: '' });
      }
      x.appts.push({ id: aid, pid, staff: +f.staff, room: f.room, visit: f.visit, svc: f.svc, status: f.status, d, f: from, t: to, msg: f.msg, forms: f.forms, rec: f.rec });
    });
    say(`Appointment added: ${f.quick ? f.qn : p.name}, ${us(d)}`);
    onClose();
  };

  const left = f.quick ? (
    <>
      <div className="grid2" style={{ marginTop: 8 }}>
        <label className="f">Client first name<input type="text" value={f.qf} onChange={set('qf')} /></label>
        <label className="f">Client last name<input type="text" value={f.ql} onChange={set('ql')} /></label>
        <label className="f">Phone<input type="tel" value={f.qp} onChange={set('qp')} /></label>
        <label className="f">Pet name<input type="text" value={f.qn} onChange={set('qn')} /></label>
        <label className="f">Species<select value={f.qs} onChange={set('qs')}><Opts list={['Dog', 'Cat', 'Rabbit', 'Horse', 'Other']} /></select></label>
      </div>
      <p className="hint">A quick appointment creates a minimal client and patient you can complete at check-in.</p>
    </>
  ) : (
    <>
      <input type="search" autoFocus={!initialPid} value={f.q} onChange={set('q')} placeholder="Search by client, email, phone, patient, #NL-ID or microchip" aria-label="Search client or patient" />
      <div className="pick">
        <div><ResultList q={f.q} results={results} onPick={pick} /></div>
        {p ? (
          <div style={{ marginTop: 'auto', borderTop: '1px solid var(--line)', paddingTop: 12 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Pav p={p} lg />
              <div>
                <b style={{ fontSize: 16 }}>{p.name}</b> <span className="muted sm">#NL-{p.id}</span>
                <div className="sm">{p.species} · {p.breed} · {sexCode(p)} · {ageTxt(p.dob)}</div>
                <div className="sm muted">{cname(c)} · {c.phone}</div>
              </div>
              <span className="sp" />
              <button className="ib sm" aria-label="Clear patient" onClick={() => setF((x) => ({ ...x, pid: null }))}><Icon n="x" /></button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {(p.alerts || []).map((a) => <Tag key={a} kind="t-alert">{a}</Tag>)}
              {(c.tags || []).map((a) => <Tag key={a} kind="t-client">{a}</Tag>)}
              {bal(c) > 0 && <span className="chip" style={{ background: 'var(--bads)', color: 'var(--bad)' }}>Balance {money(bal(c))}</span>}
            </div>
            {(p.prev || []).filter((x) => x.d <= day(30)).map((x) => (
              <div key={x.p} className="hint warn" style={{ marginTop: 6 }}>{x.d < day(0) ? 'Overdue' : 'Due soon'}: {x.p} ({us(x.d)})</div>
            ))}
          </div>
        ) : (
          <div className="empty" style={{ marginTop: 'auto' }}><Icon n="paw" c="lg" />No patient selected yet.<br />Search for a patient to preview their profile.</div>
        )}
      </div>
    </>
  );

  return (
    <div className="back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Add appointment">
        <div className="mh"><h2>Add appointment</h2><span className="sp" /><button className="ib" onClick={onClose} aria-label="Close"><Icon n="x" /></button></div>
        <div className="mb">
          <div className="apg">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <b>{f.quick ? 'Quick appointment' : 'Search'}</b><span className="sp" />
                <span className="muted sm">{f.quick ? 'Existing client?' : 'New client?'}</span>
                <button className="link sm" onClick={() => setF((x) => ({ ...x, quick: !x.quick }))}>{f.quick ? 'Search instead' : 'Switch to quick appointment'}</button>
              </div>
              {left}
            </div>
            <div className="grid2">
              <label className="f">Room <span className="opt">(optional)</span><select value={f.room} onChange={set('room')}><Opts list={[['', 'Select room'], ...ROOMS]} /></select></label>
              <label className="f">Staff<select value={f.staff} onChange={set('staff')}><Opts list={STAFF.map((s) => [s.id, s.name])} /></select></label>
              <label className="f">Visit type<select value={f.visit} onChange={set('visit')}><Opts list={[['', 'Select visit type'], ...visits]} /></select></label>
              <label className="f">Status<select value={f.status} onChange={set('status')}><Opts list={['Requested', 'Confirmed', 'Checked in']} /></select></label>
              <div className="f full" style={{ fontSize: 13, fontWeight: 600 }}>Services <span className="opt">(optional)</span>
                <div className="svcbox">
                  {SERVICES.map(([n, pr]) => (
                    <label key={n}><input type="checkbox" checked={f.svc.includes(n)} onChange={() => toggleSvc(n)} /><span>{n}</span><span>{money(pr)}</span></label>
                  ))}
                </div>
                <span className="hint info"><Icon n="info" /> Estimated price: {money(est)}</span>
              </div>
              <label className="f">From<input type="datetime-local" step="900" value={f.from} onChange={(e) => setFrom(e.target.value)} /></label>
              <label className="f">To<input type="datetime-local" step="900" value={f.to} onChange={set('to')} /></label>
              <span className="hint warn full">
                {outsideHours(db.hours, f.from) && <><Icon n="alert" /> Outside business hours</>}
                {f.to <= f.from && ' · End time must be after start'}
              </span>
              <label className="f full">Recurrence <span className="opt">(optional)</span><select value={f.rec} onChange={set('rec')}><Opts list={[['', 'Does not repeat'], 'Every week', 'Every 2 weeks', 'Every month', 'Every year']} /></select></label>
              <div className="full">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <b className="sm">Documents &amp; forms</b><span className="sp" />
                  <Menu label="Add form" buttonClass="btn sm" button={<><Icon n="plus" />Add form</>}>
                    {FORMS.filter((x) => !f.forms.includes(x)).map((x) => (
                      <button key={x} className="mi" onClick={() => setF((y) => ({ ...y, forms: [...y.forms, x] }))}><Icon n="file" />{x}</button>
                    ))}
                    {f.forms.length === FORMS.length && <div className="mi muted">All forms attached</div>}
                  </Menu>
                </div>
                <div className="formchips">
                  {f.forms.length ? f.forms.map((x, i) => <Tag key={x} kind="t-soft" onRemove={() => setF((y) => ({ ...y, forms: y.forms.filter((_, j) => j !== i) }))}>{x}</Tag>)
                    : <span className="muted sm">No forms attached yet.</span>}
                </div>
              </div>
              <label className="f full">Message for client <span className="opt">(optional)</span><textarea value={f.msg} onChange={set('msg')} placeholder="Shown in the confirmation the client receives" /></label>
            </div>
          </div>
        </div>
        <div className="mf">
          <span className="hint warn" role="alert" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn pri" onClick={save}>Add appointment</button>
        </div>
      </div>
    </div>
  );
}
