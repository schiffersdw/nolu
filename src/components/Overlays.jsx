import { useStore } from '../store.jsx';
import { ageTxt, bal, cname, day, findC, findP, money, us } from '../lib/utils.js';
import { Icon } from './ui.jsx';

export function AssistDrawer({ patientId }) {
  const { db, drawer, setDrawer } = useStore();
  if (!drawer) return null;
  const p = patientId ? findP(db, patientId) : null;
  let body;
  if (p) {
    const c = findC(db, p.client);
    const meds = (p.meds || []).filter((m) => m.st === 'Active');
    const next = (p.prev || []).filter((x) => x.d >= day(0)).sort((a, b) => (a.d < b.d ? -1 : 1))[0];
    const overdue = (p.prev || []).filter((x) => x.d < day(0));
    const w = p.w || [];
    body = (
      <div className="bubble">
        <b>Profile summary · {p.name}</b>
        <p style={{ margin: '8px 0 0' }}>
          {p.name} is a {ageTxt(p.dob)} {p.sex.toLowerCase()} {p.repro.toLowerCase()} {p.breed}
          {w.length > 0 && `, ${w.at(-1)[1]} kg (${w.length > 1 ? `${w.at(-1)[1] < w.at(-2)[1] ? 'down' : 'up'} from ${w.at(-2)[1]} kg` : 'first weight'})`}.
          {' '}Owner {cname(c)}, balance {money(bal(c))}.
        </p>
        <p style={{ margin: '8px 0 0' }}>
          {meds.length ? `Active meds: ${meds.map((m) => m.n).join('; ')}.` : 'No active medications.'}{' '}
          {(p.dx || []).length > 0 && `Latest diagnosis: ${p.dx[0].n}.`}
        </p>
        <p style={{ margin: '8px 0 0' }}>
          {overdue.length > 0 && <><b style={{ color: 'var(--bad)' }}>Overdue:</b> {overdue.map((x) => x.p).join(', ')}. </>}
          {next && `Next due: ${next.p} on ${us(next.d)}.`} {(p.alerts || []).length > 0 && `Alerts: ${p.alerts.join(', ')}.`}
        </p>
      </div>
    );
  } else {
    const od = db.tasks.filter((t) => !t.done && t.d < day(0)).length;
    const ap = db.appts.filter((a) => a.d === day(0)).length;
    const dr = db.records.filter((r) => r.status === 'draft').length;
    body = (
      <div className="bubble">
        <b>Today at {db.clinic.name}</b>
        <p style={{ margin: '8px 0 0' }}>{ap} appointments on the schedule, {od} overdue tasks and {dr} draft record{dr === 1 ? '' : 's'} waiting to be finished.</p>
      </div>
    );
  }
  return (
    <aside className="drawer" aria-label="Assist">
      <div className="mh" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 14 }}>
        <Icon n="spark" /><h2 style={{ fontSize: 17 }}>Assist</h2><span className="sp" />
        <button className="ib" onClick={() => setDrawer(false)} aria-label="Close"><Icon n="x" /></button>
      </div>
      <div className="mb" style={{ flex: 1 }}>
        {body}
        <p className="muted sm">Summaries here are assembled from the data on screen. No AI model is connected in this replica.</p>
      </div>
      <div style={{ padding: 12, borderTop: '1px solid var(--line)', display: 'flex', gap: 8 }}>
        <input type="text" placeholder="Ask about this patient or the day…" aria-label="Ask Assist" disabled />
        <button className="btn" disabled><Icon n="send" /></button>
      </div>
    </aside>
  );
}

export function Toast() {
  const { toast, undo } = useStore();
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      {toast.m}
      {toast.undoable && <button onClick={undo}>Undo</button>}
    </div>
  );
}
