import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { useActions } from '../lib/actions.js';
import { cname, day, findC, findP, slug, staffOf, t12, us } from '../lib/utils.js';
import { Av, Icon, Menu, Pav } from '../components/ui.jsx';

const COLS = [['draft', 'Draft', '#f2a93b'], ['opened', 'Opened', '#2f6fd6'], ['closed', 'Closed', '#18885a']];
const NEXT = { draft: ['opened', 'Open record'], opened: ['closed', 'Close record'], closed: ['opened', 'Reopen'] };

export default function Home() {
  const { db, update, say } = useStore();
  const A = useActions();
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const appts = db.appts.filter((a) => a.d === day(0)).sort((a, b) => (a.f < b.f ? -1 : 1));
  const recs = db.records.filter((r) => r.d >= day(-1));

  const setStatus = (a, st) => {
    update((d) => { d.appts.find((x) => x.id === a.id).status = st; });
    say(`${findP(db, a.pid).name}: ${st.toLowerCase()}`);
  };
  const moveRecord = (r, st) => {
    update((d) => { d.records.find((x) => x.id === r.id).status = st; });
    say(`Record #${r.id} is now ${st}`);
  };

  return (
    <>
      <div className="hello"><Icon n={h < 18 ? 'sun' : 'moon'} />{greeting}, {db.me.title} {db.me.first} {db.me.last}</div>

      {db.notice && (
        <div className="notice" role="status">
          <Icon n="alert" c="lg" />
          <div>
            <b>Heads up: schedule templates are moving to Team scheduling on {us(day(30))}</b>
            <p>Rules you set under Clinic profile → Schedule templates will stop applying. Recreate them in{' '}
              <Link className="link" to="/settings/scheduling">Team scheduling</Link>, which supports per-person hours, rooms and visit types.</p>
          </div>
          <button className="ib sm" aria-label="Dismiss" onClick={() => { update((d) => { d.notice = false; }, true); say('Notice dismissed', true); }}><Icon n="x" /></button>
        </div>
      )}

      <section className="card">
        <div className="ch">
          <h2>Today's schedule</h2>
          <span className="chip">{appts.length} appointment{appts.length === 1 ? '' : 's'}</span>
          <span className="sp" />
          <button className="btn pri" onClick={() => A.newAppt()}><Icon n="plus" />Add appointment</button>
        </div>
        {appts.length ? (
          <ul className="aps">
            {appts.map((a) => {
              const p = findP(db, a.pid), c = findC(db, p.client);
              return (
                <li className="ap" key={a.id}>
                  <span className="t">{t12(a.f)}</span>
                  <div>
                    <Link className="link" to={`/patient/${p.id}`}>{p.name}</Link> <span className="muted sm">· {cname(c)}</span>
                    <div className="muted sm">{a.visit} · {a.room || 'No room'} · until {t12(a.t)}</div>
                  </div>
                  <span className={`pill st-${slug(a.status)}`}>{a.status}</span>
                  <Av s={staffOf(a.staff)} />
                  <Menu label="Appointment actions">
                    {['Confirmed', 'Checked in', 'Completed', 'Canceled'].map((st) => (
                      <button key={st} className="mi" onClick={() => setStatus(a, st)}><Icon n={st === 'Canceled' ? 'x' : 'check'} />Mark {st.toLowerCase()}</button>
                    ))}
                    <button className="mi" onClick={() => A.addRecord(p.id)}><Icon n="file" />Start record</button>
                  </Menu>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty"><Icon n="cal" c="lg" />No appointments today</div>
        )}
      </section>

      <section className="card">
        <div className="ch"><h2>Latest records</h2><span className="muted sm">last 2 days</span></div>
        <div className="kan">
          {COLS.map(([k, label, color]) => {
            const L = recs.filter((r) => r.status === k);
            return (
              <div className="col" key={k}>
                <div className="colh">{label}<span className="chip">{L.length} record{L.length === 1 ? '' : 's'}</span></div>
                {L.length ? L.map((r) => {
                  const p = findP(db, r.pid);
                  return (
                    <div className="rec" style={{ '--c': color }} key={r.id}>
                      <div className="row">
                        <Pav p={p} /><span className="no">#{r.id}</span><span className="muted sm">{us(r.d)}</span><span className="sp" />
                        <Av s={staffOf(r.vet)} />
                        <Menu label="Record actions">
                          <button className="mi" onClick={() => A.openPatient(p.id)}><Icon n="eye" />Open patient</button>
                          <button className="mi" onClick={() => moveRecord(r, NEXT[r.status][0])}><Icon n="swap" />{NEXT[r.status][1]}</button>
                        </Menu>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <Link className="link" style={{ color: 'var(--ink)' }} to={`/patient/${p.id}`}>{r.type} <Icon n="chev" /></Link>
                        <div className="muted sm">{p.name} · {p.species}</div>
                      </div>
                    </div>
                  );
                }) : <div className="empty sm"><Icon n="file" />No records</div>}
              </div>
            );
          })}
        </div>
      </section>
      <p className="sample">Sample clinic data for the replica — every name, number and address is made up.</p>
    </>
  );
}
