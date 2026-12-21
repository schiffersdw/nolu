import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { useActions } from '../lib/actions.js';
import { ageTxt, bal, cname, day, findC, findP, lastW, money, parse, us } from '../lib/utils.js';
import { Icon, Pav, Placeholder, Tag } from '../components/ui.jsx';
import { PatientMenu } from './Patients.jsx';

function WeightChart({ w = [] }) {
  if (w.length < 2) return <div className="empty sm">Add a second weight to see the trend</div>;
  const xs = w.map((x) => parse(x[0]).getTime()), ys = w.map((x) => x[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) - 0.3, y1 = Math.max(...ys) + 0.3;
  const pts = w.map((x, i) => [((xs[i] - x0) / (x1 - x0 || 1)) * 400, 110 - ((x[1] - y0) / (y1 - y0)) * 95]);
  const line = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
  return (
    <>
      <div className="fig">
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" role="img" aria-label={`Weight from ${ys[0]} to ${ys.at(-1)} kg`}>
          <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e0532f" stopOpacity=".28" /><stop offset="1" stopColor="#e0532f" stopOpacity="0" /></linearGradient></defs>
          <path d={`${line} L400 120 L0 120 Z`} fill="url(#wg)" />
          <path d={line} fill="none" stroke="#e0532f" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="muted sm" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>{us(w[0][0])} · {ys[0]} kg</span><span>high {Math.max(...ys)} kg</span><span>{us(w.at(-1)[0])} · {ys.at(-1)} kg</span>
      </div>
    </>
  );
}

const TABS = [['prev', 'Preventive', 'prev'], ['diets', 'Diets', 'diets'], ['meds', 'Medication', 'meds'], ['diag', 'Diagnostics', 'diag'], ['dx', 'Diagnoses', 'dx']];

export default function PatientCard() {
  const { id } = useParams();
  const { db, update, say, setModal } = useStore();
  const A = useActions();
  const [tab, setTab] = useState('prev');
  const [editDue, setEditDue] = useState(null);
  const [wForm, setWForm] = useState(null);
  const [noteDraft, setNoteDraft] = useState(null);
  const [cnoteDraft, setCnoteDraft] = useState(null);
  const [sec, setSec] = useState({ cnotes: true, inv: false, well: false, co: false });

  const p = findP(db, id);
  if (!p) return <Placeholder title="Patient not found" text="This patient doesn't exist in the sample data." icon="paw" />;
  const c = findC(db, p.client);
  const w = lastW(p);
  const pets = db.patients.filter((x) => x.client === c.id);
  const editP = (fn, undoable) => update((d) => fn(findP(d, id), d), undoable);
  const editC = (fn, undoable) => update((d) => fn(findC(d, p.client)), undoable);

  const saveWeight = (e) => {
    e.preventDefault();
    const v = parseFloat(wForm.v);
    if (!(v > 0)) return;
    editP((x) => { x.w = [...(x.w || []), [wForm.d || day(0), v]].sort((a, b) => (a[0] < b[0] ? -1 : 1)); });
    setWForm(null);
    say(`Weight ${v} kg recorded`);
  };
  const Sec = ({ k, label, extra, children }) => (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
      <button className="sec" style={{ paddingLeft: 0 }} onClick={() => setSec((s) => ({ ...s, [k]: !s[k] }))}>{label}{extra} <Icon n={sec[k] ? 'down' : 'chev'} /></button>
      {sec[k] && <div style={{ padding: '4px 0 10px' }}>{children}</div>}
    </div>
  );

  return (
    <div className="pgrid">
      <section className="card">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid var(--line)', marginBottom: 12 }}>
          {(p.alerts || []).map((a, i) => (
            <Tag key={a + i} kind="t-alert" onRemove={() => { editP((x) => x.alerts.splice(i, 1), true); say(`Alert “${a}” removed`, true); }}>{a}</Tag>
          ))}
          <button className="btn ghost sm" onClick={() => setModal({ t: 'prompt', title: 'Add patient alert', label: 'Alert', ph: 'e.g. Needs muzzle', onOk: (v) => editP((x) => { x.alerts = [...(x.alerts || []), v]; }) })}><Icon n="plus" />Alert</button>
        </div>

        <div className="phead">
          <span className="nm">{p.name}</span><span className="sep">|</span>{p.breed}<span className="sep">|</span>{p.sex} – {p.repro}
          <span className="sep">|</span>{ageTxt(p.dob)}{w && <><span className="sep">|</span>{w} kg</>}
          {!p.active && <span className="pill st-canceled">Archived</span>}
          <span className="sp" /><PatientMenu p={p} />
        </div>

        <div className="ov">
          <div>
            <div className="lbl">Overview</div>
            <dl className="kv">
              <dt>Color</dt><dd>{p.color || '-'}</dd><dt>Microchip</dt><dd>{p.chip || '-'}</dd>
              <dt>Allergies</dt><dd>{p.allergies || 'None recorded'}</dd><dt>Blood type</dt><dd>{p.blood || '-'}</dd><dt>Last visit</dt><dd>{us(p.last)}</dd>
            </dl>
          </div>
          <div>
            <div className="lbl">Weight <span className="sp" /><span className="muted sm" style={{ fontWeight: 600 }}>{w ? `${w} kg` : 'no weight yet'}</span>
              <button className="ib sm" aria-label="Add weight" onClick={() => setWForm((f) => (f ? null : { v: '', d: day(0) }))}><Icon n="plus" /></button>
            </div>
            {wForm && (
              <form onSubmit={saveWeight} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input type="number" step="0.1" min="0" placeholder="kg" required autoFocus style={{ maxWidth: 120 }} value={wForm.v} onChange={(e) => setWForm({ ...wForm, v: e.target.value })} aria-label="Weight in kg" />
                <input type="date" style={{ maxWidth: 170 }} value={wForm.d} onChange={(e) => setWForm({ ...wForm, d: e.target.value })} aria-label="Weight date" />
                <button className="btn pri sm" type="submit">Save</button>
              </form>
            )}
            <WeightChart w={p.w} />
          </div>
        </div>

        <div style={{ paddingTop: 14 }}>
          <div className="lbl">Patient notes <span className="chip">Always private</span><span className="sp" />
            <button className="ib sm" aria-label="Edit notes" onClick={() => setNoteDraft(noteDraft === null ? p.notes || '' : null)}><Icon n="edit" /></button>
          </div>
          {noteDraft !== null ? (
            <>
              <textarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} aria-label="Patient notes" />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button className="btn sm" onClick={() => setNoteDraft(null)}>Cancel</button>
                <button className="btn pri sm" onClick={() => { editP((x) => { x.notes = noteDraft; }); setNoteDraft(null); say('Patient notes saved'); }}>Save note</button>
              </div>
            </>
          ) : <p className="sm" style={{ margin: 0 }}>{p.notes || 'No notes yet.'}</p>}
        </div>

        <div className="tabs" role="tablist">
          {TABS.map(([k, l, field]) => {
            const n = (p[field] || []).length;
            return <button key={k} className={`tab ${tab === k ? 'on' : ''}`} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setEditDue(null); }}>{l}{n ? ` (${n})` : ''}</button>;
          })}
        </div>
        <div style={{ paddingTop: 6 }}>
          <TabBody p={p} tab={tab} editDue={editDue} setEditDue={setEditDue}
            onDue={(i, v) => { if (v) { editP((x) => { x.prev[i].d = v; }); say(`${p.prev[i].p} now due ${us(v)}`); } setEditDue(null); }} />
        </div>
      </section>

      <section className="card ccard">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {(c.tags || []).map((t, i) => (
            <Tag key={t + i} kind="t-client" onRemove={() => { editC((x) => x.tags.splice(i, 1), true); say(`Tag “${t}” removed`, true); }}>{t}</Tag>
          ))}
          <button className="btn ghost sm" onClick={() => setModal({ t: 'prompt', title: 'Add client tag', label: 'Tag', ph: 'e.g. Prefers mornings', onOk: (v) => editC((x) => { x.tags = [...(x.tags || []), v]; }) })}><Icon n="plus" />Client tag</button>
        </div>
        <div>
          <span className="link" style={{ fontSize: 17, cursor: 'default' }}>{cname(c)}</span>
          <div className="muted sm">Client since {us(pets.map((x) => x.created).sort()[0])}</div>
        </div>
        <div className="balbox">
          <div><span style={{ color: 'var(--bad)', fontWeight: 700 }}>Outstanding balance:</span> <b>{money(bal(c))}</b></div>
          <div><span style={{ color: 'var(--ok)', fontWeight: 700 }}>Client credit:</span> <b>{money(c.credit || 0)}</b></div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="btn pri sm" onClick={() => setModal({ t: 'pay', kind: 'pay', cid: c.id })}>Add payment</button>
            <button className="btn sm" onClick={() => setModal({ t: 'pay', kind: 'credit', cid: c.id })}>Issue credit note</button>
          </div>
        </div>
        <div className="cline"><Icon n="mail" /><span>{c.email}</span></div>
        <div className="cline"><Icon n="mobile" /><span>{c.app ? 'Client app installed' : <>App not installed · <button className="link" onClick={() => say(`Install instructions queued for ${c.email} (not actually sent)`)}>Send instructions</button></>}</span></div>
        <div className="cline"><Icon n="phone" /><span>{c.phone}</span></div>
        <div className="cline"><Icon n="pin" /><span>{c.addr}{c.addr2 && <><br /><span className="muted sm">{c.addr2}</span></>}</span></div>
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
          <div className="lbl">Pets</div>
          <div className="pets">
            {pets.map((x) => <Link key={x.id} className={`petb ${x.id === p.id ? 'on' : ''}`} to={`/patient/${x.id}`}><Pav p={x} />{x.name}</Link>)}
            <button className="ib sm" aria-label="Add pet for this client" onClick={() => A.addPatient(c.id)}><Icon n="plus" /></button>
          </div>
        </div>
        <Sec k="cnotes" label="Client internal notes">
          {cnoteDraft !== null ? (
            <>
              <textarea value={cnoteDraft} onChange={(e) => setCnoteDraft(e.target.value)} aria-label="Client notes" />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button className="btn sm" onClick={() => setCnoteDraft(null)}>Cancel</button>
                <button className="btn pri sm" onClick={() => { editC((x) => { x.notes = cnoteDraft; }); setCnoteDraft(null); say('Client notes saved'); }}>Save</button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <p className="sm" style={{ margin: 0, flex: 1 }}>{c.notes || 'No notes.'}</p>
              <button className="ib sm" aria-label="Edit client notes" onClick={() => setCnoteDraft(c.notes || '')}><Icon n="edit" /></button>
            </div>
          )}
        </Sec>
        <Sec k="inv" label="Invoices" extra={(c.inv || []).length > 0 && <> <span className="chip" style={{ background: 'var(--bads)', color: 'var(--bad)' }}>{c.inv.length} unpaid</span></>}>
          {(c.inv || []).length ? c.inv.map((i) => <div key={i.no} className="inv"><span>{i.no}<br /><span className="muted">{us(i.d)}</span></span><b>{money(i.a)}</b></div>) : <span className="muted sm">No unpaid invoices</span>}
        </Sec>
        <Sec k="well" label="Wellness plans">{c.well ? <span className="chip">{c.well}</span> : <span className="muted sm">No plan</span>}</Sec>
        <Sec k="co" label="Co-owners / contact persons">
          {(c.co || []).length ? c.co.map((x) => <div key={x.n} className="sm"><b>{x.n}</b><br />{x.p} {x.e}</div>) : <span className="muted sm">None</span>}
        </Sec>
      </section>
    </div>
  );
}

function TabBody({ p, tab, editDue, setEditDue, onDue }) {
  if (tab === 'prev') {
    const L = p.prev || [];
    if (!L.length) return <div className="empty">No reminders set</div>;
    return (
      <div className="scroll"><table>
        <thead><tr><th>Reminder protocol</th><th>Item</th><th>Administered</th><th>Due date</th></tr></thead>
        <tbody>{L.map((x, i) => (
          <tr key={x.p}>
            <td>{x.p}</td><td>{x.i}</td><td style={{ whiteSpace: 'nowrap' }}>{us(x.a)}</td>
            <td>{editDue === i
              ? <input type="date" defaultValue={x.d} autoFocus style={{ maxWidth: 170 }} onChange={(e) => onDue(i, e.target.value)} onBlur={() => setEditDue(null)} aria-label="Due date" />
              : <button className={`due ${x.d < day(0) ? 'late' : ''}`} title="Change due date" onClick={() => setEditDue(i)}>● {us(x.d)}</button>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    );
  }
  if (tab === 'meds') {
    const L = p.meds || [];
    if (!L.length) return <div className="empty">No medications</div>;
    return (
      <div className="scroll"><table>
        <thead><tr><th>Medication</th><th>Instructions</th><th>Prescribed</th><th>Refills</th><th>Status</th></tr></thead>
        <tbody>{L.map((m) => <tr key={m.n}><td><b>{m.n}</b><div className="muted sm">{m.q}</div></td><td className="sm">{m.s}</td><td style={{ whiteSpace: 'nowrap' }}>{us(m.d)}</td><td>{m.r}</td><td><span className="pill st-completed">{m.st}</span></td></tr>)}</tbody>
      </table></div>
    );
  }
  if (tab === 'diag') {
    const L = p.diag || [];
    if (!L.length) return <div className="empty">No diagnostics</div>;
    return <table><thead><tr><th>Test</th><th>Date</th><th>Result</th></tr></thead><tbody>{L.map((m) => <tr key={m.n}><td>{m.n}</td><td>{us(m.d)}</td><td className="sm">{m.r}</td></tr>)}</tbody></table>;
  }
  if (tab === 'dx') {
    const L = p.dx || [];
    if (!L.length) return <div className="empty">No diagnoses</div>;
    return <table><thead><tr><th>Diagnosis</th><th>Date</th></tr></thead><tbody>{L.map((m) => <tr key={m.n}><td>{m.n}</td><td>{us(m.d)}</td></tr>)}</tbody></table>;
  }
  const L = p.diets || [];
  if (!L.length) return <div className="empty">No diets recorded</div>;
  return <table><thead><tr><th>Diet</th><th>Started</th><th>Notes</th></tr></thead><tbody>{L.map((m) => <tr key={m.n}><td>{m.n}</td><td>{us(m.d)}</td><td className="sm">{m.s}</td></tr>)}</tbody></table>;
}
