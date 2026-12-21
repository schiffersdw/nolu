import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { WEEKDAYS } from '../data/seed.js';
import { day, slug, us } from '../lib/utils.js';
import { Icon, Opts, Toggle } from '../components/ui.jsx';

function HoursGrid({ field }) {
  const { db, update } = useStore();
  const set = (i, k, v) => update((d) => { d[field][i][k] = v; });
  return (
    <div className="hrs">
      {[1, 2, 3, 4, 5, 6, 0].map((i) => {
        const h = db[field][i];
        return (
          <div key={i} style={{ display: 'contents' }}>
            <b>{WEEKDAYS[i]}</b>
            <Toggle checked={h.on} onChange={(v) => set(i, 'on', v ? 1 : 0)} label={`${WEEKDAYS[i]} open`} />
            {h.on ? (
              <>
                <input type="time" value={h.f} onChange={(e) => set(i, 'f', e.target.value)} aria-label={`${WEEKDAYS[i]} from`} />
                <input type="time" value={h.t} onChange={(e) => set(i, 't', e.target.value)} aria-label={`${WEEKDAYS[i]} to`} />
              </>
            ) : <><span className="muted sm">Closed</span><span /></>}
          </div>
        );
      })}
    </div>
  );
}

function VisitTypes() {
  const { db, update } = useStore();
  return (
    <>
      <div className="hint" style={{ background: 'var(--soft)', padding: '10px 14px', borderRadius: 10, marginBottom: 16, display: 'flex', gap: 8 }}>
        <Icon n="info" />Ticking a category ticks every visit type in it. Untick the ones that don't apply.
      </div>
      <div className="vt">
        {db.vt.map((c, ci) => {
          const n = c.items.filter((i) => i.on).length;
          return (
            <div key={c.name}>
              <label className="ck cat">
                <input type="checkbox" checked={n === c.items.length}
                  ref={(el) => { if (el) el.indeterminate = n > 0 && n < c.items.length; }}
                  onChange={(e) => update((d) => d.vt[ci].items.forEach((i) => { i.on = e.target.checked; }))} />
                {c.name}
              </label>
              {c.items.map((it, ii) => (
                <label key={it.n} className="ck">
                  <input type="checkbox" checked={it.on} onChange={(e) => update((d) => { d.vt[ci].items[ii].on = e.target.checked; })} />{it.n}
                </label>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Notifications() {
  const { db, update } = useStore();
  const [open, setOpen] = useState({ Appointments: true });
  return db.notifs.map((g, gi) => (
    <div className="acc" key={g.g}>
      <button className="acch" onClick={() => setOpen((o) => ({ ...o, [g.g]: !o[g.g] }))}>{g.g}<span className="sp" /><Icon n={open[g.g] ? 'up' : 'down'} /></button>
      {open[g.g] && g.rows.map((r, ri) => (
        <div className="nrow" key={r[0]}>
          <span>{r[0]}</span>
          {[['Personal', 1, 2], ['Clinic', 3, 4]].map(([l, a, e]) => (
            <div className="ngrp" key={l}>{l}
              <div>
                <Icon n="screen" />
                <Toggle checked={r[a]} label={`${l} in-app: ${r[0]}`} onChange={(v) => update((d) => { d.notifs[gi].rows[ri][a] = v ? 1 : 0; })} />
                {r[e] !== null && <><Icon n="mail" /><Toggle checked={r[e]} label={`${l} email: ${r[0]}`} onChange={(v) => update((d) => { d.notifs[gi].rows[ri][e] = v ? 1 : 0; })} /></>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  ));
}

const TabBar = ({ tabs, tab, setTab, onSave }) => (
  <div className="stabs">
    {tabs.map(([k, l]) => <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
    <span className="sp" />
    <button className="btn pri sm" onClick={onSave}>Save</button>
  </div>
);

export function MyProfile() {
  const { db, update, say } = useStore();
  const [tab, setTab] = useState('vt');
  const m = db.me;
  const set = (k) => (e) => update((d) => { d.me[k] = e.target.value; });
  return (
    <section className="card">
      <div className="muted" style={{ fontWeight: 700, marginBottom: 8 }}>My profile</div>
      <TabBar tab={tab} setTab={setTab} onSave={() => say('Profile saved')} tabs={[['acct', 'My account'], ['vt', 'Visit types'], ['sch', 'Schedule'], ['notif', 'Notification preferences']]} />
      {tab === 'acct' && (
        <div className="grid2">
          <label className="f">Title<select value={m.title} onChange={set('title')}><Opts list={['Dr.', 'Mr.', 'Ms.', 'Mx.', '']} /></select></label>
          <label className="f">Role<select value={m.role} onChange={set('role')}><Opts list={['Veterinarian', 'Technician', 'Receptionist', 'Practice manager']} /></select></label>
          <label className="f">First name<input type="text" value={m.first} onChange={set('first')} /></label>
          <label className="f">Last name<input type="text" value={m.last} onChange={set('last')} /></label>
          <label className="f">Email<input type="email" value={m.email} onChange={set('email')} /></label>
          <label className="f">Phone<input type="tel" value={m.phone} onChange={set('phone')} /></label>
        </div>
      )}
      {tab === 'vt' && <><p className="muted sm" style={{ marginTop: 0 }}>Visit types you can be booked for. Clients only see the ones that are on here and on the clinic.</p><VisitTypes /></>}
      {tab === 'sch' && <><p className="muted sm" style={{ marginTop: 0 }}>Your own bookable hours. Appointments outside these show a warning.</p><HoursGrid field="myHours" /></>}
      {tab === 'notif' && <Notifications />}
    </section>
  );
}

export function ClinicProfile() {
  const { db, update, say } = useStore();
  const [tab, setTab] = useState('acct');
  const c = db.clinic;
  const set = (k) => (e) => update((d) => { d.clinic[k] = e.target.value; });
  const onLogo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => update((d) => { d.clinic.logo = r.result; });
    r.readAsDataURL(f);
  };
  return (
    <section className="card">
      <div className="ch"><h2 style={{ fontSize: 19 }}><Icon n="home" /> Clinic profile</h2></div>
      <TabBar tab={tab} setTab={setTab} onSave={() => say('Clinic profile saved')} tabs={[['acct', 'Clinic account'], ['vt', 'Visit types'], ['sch', 'Business hours'], ['tpl', 'Schedule templates'], ['pref', 'Preferences']]} />
      {tab === 'acct' && (
        <>
          <div className="hint" style={{ background: 'var(--soft)', padding: '10px 14px', borderRadius: 10, marginBottom: 16, display: 'flex', gap: 8 }}><Icon n="eye" />Clients see this information when they book online or in the app.</div>
          <div className="grid2">
            <label className="f">Clinic name<input type="text" value={c.name} onChange={set('name')} /><span className="hint info">Changing the name also changes your online booking link and embed code.</span></label>
            <label className="f">Clinic website <span className="opt">(optional)</span><input type="url" value={c.web} onChange={set('web')} placeholder="https://" /></label>
            <label className="f">Phone<input type="tel" value={c.phone} onChange={set('phone')} /></label>
            <label className="f">Email<input type="email" value={c.email} onChange={set('email')} /></label>
            <label className="f">Address<input type="text" value={c.addr} onChange={set('addr')} /></label>
            <div className="f" style={{ fontSize: 13, fontWeight: 600 }}>Logo <span className="opt">(optional)</span>
              <input type="file" accept="image/*" onChange={onLogo} style={{ padding: 8, border: '1px dashed var(--line)', borderRadius: 9 }} aria-label="Upload logo" />
              {c.logo && <div className="logo-prev"><img src={c.logo} alt="Clinic logo" /><button className="ib sm" aria-label="Remove logo" onClick={() => update((d) => { d.clinic.logo = ''; })}><Icon n="x" /></button></div>}
            </div>
          </div>
        </>
      )}
      {tab === 'vt' && <><p className="muted sm" style={{ marginTop: 0 }}>Visit types offered by the clinic. Staff pick from these in their own profile.</p><VisitTypes /></>}
      {tab === 'sch' && <HoursGrid field="hours" />}
      {tab === 'tpl' && (
        <div className="notice"><Icon n="alert" /><div><b>Being retired on {us(day(30))}</b><p>Schedule templates and blocks are replaced by <Link className="link" to="/settings/scheduling">Team scheduling</Link>.</p></div></div>
      )}
      {tab === 'pref' && (
        <div style={{ display: 'grid', gap: 14, maxWidth: 560 }}>
          <label className="sw"><input type="checkbox" defaultChecked />Allow online booking</label>
          <label className="sw"><input type="checkbox" defaultChecked />Send appointment reminders 24 h before</label>
          <label className="sw"><input type="checkbox" />Require deposit for new clients</label>
          <label className="f">Default appointment length<select defaultValue="30 min"><Opts list={['15 min', '20 min', '30 min', '45 min']} /></select></label>
          <label className="f">Currency<select defaultValue="USD ($)"><Opts list={['USD ($)', 'CAD ($)']} /></select></label>
        </div>
      )}
    </section>
  );
}

export function BookingLink() {
  const { db, say } = useStore();
  const url = `https://book.nolu.example/${slug(db.clinic.name)}`;
  const embed = `<iframe src="${url}?embed=1" width="100%" height="720" style="border:0"></iframe>`;
  const copy = (v) => navigator.clipboard?.writeText(v).then(() => say('Copied to clipboard'), () => say('Copy blocked here; select the text and copy it'));
  return (
    <section className="card">
      <div className="ch"><h2>Online booking link</h2></div>
      <p className="muted" style={{ marginTop: 0 }}>Share this link or embed it on your website. It updates when the clinic name changes.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input type="text" readOnly value={url} style={{ flex: 1, minWidth: 220 }} aria-label="Booking link" />
        <button className="btn" onClick={() => copy(url)}><Icon n="copy" />Copy link</button>
      </div>
      <label className="f" style={{ marginTop: 16 }}>Embed code<textarea readOnly rows={3} value={embed} /></label>
      <button className="btn" style={{ marginTop: 8 }} onClick={() => copy(embed)}><Icon n="copy" />Copy embed code</button>
    </section>
  );
}

export function NotificationsPage() {
  const { db, update } = useStore();
  return (
    <section className="card">
      <div className="ch"><h2>Notifications</h2><span className="sp" /><button className="btn sm" onClick={() => update((d) => d.bell.forEach((b) => { b.r = 1; }))}>Mark all read</button></div>
      {db.bell.map((b, i) => (
        <div key={i} className="cline" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
          <Icon n={b.r ? 'check' : 'bell'} />
          <div><div style={{ fontWeight: b.r ? 500 : 700 }}>{b.t}</div><div className="muted sm">{b.w}</div></div>
        </div>
      ))}
    </section>
  );
}
