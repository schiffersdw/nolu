import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { STAFF, ROOMS } from '../data/seed.js';
import { cname, day, findC, findP, nextId, staffOf, t12, us } from '../lib/utils.js';
import { Av, Icon, Menu, Opts, Toggle } from './ui.jsx';

const GROUPS = [['overdue', 'Overdue'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['later', 'Later']];
const groupOf = (d) => (d < day(0) ? 'overdue' : d === day(0) ? 'today' : d === day(1) ? 'tomorrow' : 'later');

export default function TasksRail() {
  const { db, update, say } = useStore();
  const [open, setOpen] = useState({ overdue: true, today: true, tomorrow: false, later: false });
  const [more, setMore] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const pending = db.tasks.filter((t) => !t.done);

  const done = (t) => { update((d) => { d.tasks.find((x) => x.id === t.id).done = true; }, true); say(`Done: ${t.n}`, true); };
  const remove = (t) => { update((d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id); }, true); say('Task deleted', true); };
  const snooze = (t) => { update((d) => { d.tasks.find((x) => x.id === t.id).d = day(1); }); say(`Moved to tomorrow: ${t.n}`); };

  return (
    <aside className="rail">
      <div className="rh rel">
        <h2>Tasks</h2><span className="sp" />
        <button className="btn pri sm" onClick={() => setShowForm((s) => !s)}><Icon n="plus" />Add task</button>
        {showForm && (
          <TaskForm
            onCancel={() => setShowForm(false)}
            onSave={(t) => {
              update((d) => { d.tasks.push({ ...t, id: nextId(d) }); });
              const g = groupOf(t.d);
              setOpen((o) => ({ ...o, [g]: true }));
              setShowForm(false);
              say(`Task added to ${g}`);
            }}
          />
        )}
      </div>
      {GROUPS.map(([k, label]) => {
        let L = pending.filter((t) => groupOf(t.d) === k).sort((a, b) => (a.d + (a.f || '')).localeCompare(b.d + (b.f || '')));
        if (k === 'overdue') L.reverse();
        const shown = k === 'overdue' && !more ? L.slice(0, 4) : L;
        const od = k === 'overdue';
        return (
          <div className="grp" key={k}>
            <button className={`gh ${od ? 'od' : ''}`} aria-expanded={open[k]} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}>
              {label}<span className={`chip ${od ? 'od' : ''}`}>{L.length}{od ? '' : ' due'}</span><span className="sp" />
              <Icon n={open[k] ? 'up' : 'down'} />
            </button>
            {open[k] && (
              <>
                {shown.length ? shown.map((t) => <TaskItem key={t.id} t={t} od={od} onDone={done} onDelete={remove} onSnooze={snooze} />)
                  : <div className="empty sm">Nothing {od ? 'overdue' : 'scheduled'}</div>}
                {od && L.length > 4 && (
                  <button className="btn sm" style={{ width: '100%', justifyContent: 'center', marginBottom: 10 }} onClick={() => setMore((m) => !m)}>
                    {more ? 'Show less' : `Load ${L.length - 4} more`}
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </aside>
  );
}

function TaskItem({ t, od, onDone, onDelete, onSnooze }) {
  const { db } = useStore();
  const p = t.pid ? findP(db, t.pid) : null;
  const when = (od || t.d > day(1) ? us(t.d) + ' · ' : '') + (t.all ? 'All day' : `${t12(t.f)} – ${t12(t.t)}`);
  return (
    <div className={`task ${od ? 'od' : ''}`}>
      <button className="cb" onClick={() => onDone(t)} aria-label={`Mark “${t.n}” done`} />
      <div className="tx">
        <b>{t.n}</b>
        <span className="muted">{when}{p && <> · <Link className="link sm" to={`/patient/${p.id}`}>{p.name}</Link></>}</span>
      </div>
      <Av s={staffOf(t.staff)} />
      <Menu label="Task actions">
        <button className="mi" onClick={() => onSnooze(t)}><Icon n="cal" />Move to tomorrow</button>
        <button className="mi bad" onClick={() => onDelete(t)}><Icon n="x" />Delete task</button>
      </Menu>
    </div>
  );
}

function TaskForm({ onSave, onCancel }) {
  const { db } = useStore();
  const [f, setF] = useState({ n: '', d: day(0), d2: day(0), all: true, staff: 1, f: '09:00', t: '09:15', rec: '', room: '', pid: '', notes: '', avail: true });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    if (!f.n.trim()) return;
    onSave({ n: f.n.trim(), d: f.d, f: f.f, t: f.t, all: f.all, staff: +f.staff, pid: f.pid ? +f.pid : null, notes: f.notes });
  };
  return (
    <form className="popm tf" onSubmit={submit}>
      <input className="full" type="text" placeholder="Task name" value={f.n} onChange={set('n')} aria-label="Task name" required autoFocus />
      <label className="f">From<input type="date" value={f.d} onChange={set('d')} /></label>
      <label className="f">To<input type="date" value={f.d2} onChange={set('d2')} /></label>
      <label className="ck"><input type="checkbox" checked={f.all} onChange={set('all')} />All day</label>
      <select value={f.staff} onChange={set('staff')} aria-label="Assignee"><Opts list={STAFF.map((s) => [s.id, s.name])} /></select>
      {!f.all && (
        <>
          <label className="f">Start<input type="time" value={f.f} onChange={set('f')} /></label>
          <label className="f">End<input type="time" value={f.t} onChange={set('t')} /></label>
        </>
      )}
      <select className="full" value={f.rec} onChange={set('rec')} aria-label="Recurrence"><Opts list={[['', 'Does not repeat'], 'Daily', 'Weekly', 'Monthly']} /></select>
      <select value={f.room} onChange={set('room')} aria-label="Room"><Opts list={[['', 'No room'], ...ROOMS]} /></select>
      <select value={f.pid} onChange={set('pid')} aria-label="Patient">
        <Opts list={[['', 'No patient'], ...db.patients.filter((p) => p.active).map((p) => [p.id, `${p.name} · ${cname(findC(db, p.client))}`])]} />
      </select>
      <textarea className="full" placeholder="Add your notes here" value={f.notes} onChange={set('notes')} aria-label="Notes" />
      <Toggle className="full" checked={f.avail} onChange={(v) => setF((x) => ({ ...x, avail: v }))}>Keep me available for appointments</Toggle>
      <div className="full" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn pri" type="submit"><Icon n="check" />Save task</button>
      </div>
    </form>
  );
}
