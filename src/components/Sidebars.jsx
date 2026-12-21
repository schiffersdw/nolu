import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { useActions } from '../lib/actions.js';
import { ageTxt, bal, cname, day, findC, findP, lastW, money, sexCode, us } from '../lib/utils.js';
import { Icon, Pav, Tag } from './ui.jsx';

const SL = ({ to, icon, label, on }) => (
  <Link className={`sl ${on ? 'on' : ''}`} to={to}><Icon n={icon} />{label}</Link>
);

export const SETTINGS_PAGES = [
  ['onboarding', 'flag', 'My onboarding', 'Personal'],
  ['team', 'users', 'Team', 'Clinic'], ['scheduling', 'cal', 'Team scheduling', 'Clinic'], ['fiscal', 'file', 'Billing entity', 'Clinic'],
  ['subscription', 'card', 'Subscription', 'Clinic'], ['import', 'up2', 'Import data', 'Clinic'], ['integrations', 'link', 'Integrations', 'Clinic'],
  ['assist', 'spark', 'Assist settings', 'Clinic'], ['merge', 'merge', 'Merge clients / patients', 'Clinic'],
  ['products', 'box', 'Products', 'Inventory'], ['suppliers', 'cart', 'Suppliers', 'Inventory'],
];

export function ClinicSide() {
  const { pathname: p } = useLocation();
  return (
    <aside className="side">
      <h4>Clinic</h4>
      <SL to="/" icon="home" label="Home" on={p === '/'} />
      <SL to="/patients" icon="paw" label="Patients" on={p === '/patients'} />
      <SL to="/new-patients" icon="plus" label="New patients" on={p === '/new-patients'} />
      <SL to="/booking-link" icon="link" label="Booking link" on={p === '/booking-link'} />
      <SL to="/flowboard" icon="board" label="Flowboard" on={p === '/flowboard'} />
      <h4>Communication</h4>
      <SL to="/chat" icon="msg" label="Chat" on={p === '/chat'} />
      <SL to="/notifications" icon="bell" label="Notifications" on={p === '/notifications'} />
      <h4>Settings</h4>
      <SL to="/settings/clinic" icon="gear" label="Clinic settings" on={false} />
    </aside>
  );
}

export function SettingsSide() {
  const { pathname: p } = useLocation();
  const group = (g) => SETTINGS_PAGES.filter((x) => x[3] === g).map(([k, icon, label]) => (
    <SL key={k} to={`/settings/${k}`} icon={icon} label={label} on={p === `/settings/${k}`} />
  ));
  return (
    <aside className="side">
      <h4>Personal</h4>
      <SL to="/settings/profile" icon="user" label="My profile" on={p === '/settings/profile'} />
      {group('Personal')}
      <h4>Clinic</h4>
      <SL to="/settings/clinic" icon="home" label="Clinic profile" on={p === '/settings/clinic'} />
      {group('Clinic')}
      <h4>Inventory</h4>
      {group('Inventory')}
    </aside>
  );
}

export function PatientSide({ id }) {
  const { db, say, setDrawer } = useStore();
  const A = useActions();
  const { pathname } = useLocation();
  const [sec, setSec] = useState({ client: true, patient: true });
  const p = findP(db, id);
  if (!p) return <ClinicSide />;
  const c = findC(db, p.client);
  const w = lastW(p);
  const trend = p.w && p.w.length > 1 ? (p.w.at(-1)[1] < p.w.at(-2)[1] ? '↓' : '↑') : '';
  const active = (p.meds || []).filter((m) => m.st === 'Active');
  const upcoming = (p.prev || []).filter((x) => x.d >= day(0)).sort((a, b) => (a.d < b.d ? -1 : 1));
  const toggle = (k) => setSec((s) => ({ ...s, [k]: !s[k] }));
  const copyId = () => navigator.clipboard?.writeText(`NL-${p.id}`).then(() => say('Patient ID copied'), () => say('Copy blocked here'));

  return (
    <aside className="side">
      <div className="psum">
        <Pav p={p} lg />
        <div>
          <Link className="link" to={`/patient/${p.id}`} style={{ fontSize: 16 }}>{p.name}</Link>{' '}
          <span className="muted sm">#NL-{p.id}</span>
          <button className="ib sm" onClick={copyId} aria-label="Copy patient ID"><Icon n="copy" /></button>
          <div className="sm">{cname(c)}</div>
        </div>
      </div>
      <div className="bal">
        <div><span className="neg">Outstanding balance:</span> {money(bal(c))}</div>
        <div><span className="pos">Client credit:</span> {money(c.credit || 0)}</div>
      </div>
      <div className="aibox">
        <button className="aib" onClick={() => setDrawer(true)}><Icon n="spark" />Ask Assist</button>
        <button className="aib b2" onClick={() => setDrawer(true)}><Icon n="file" />Summarize profile</button>
      </div>

      <button className="sec" onClick={() => toggle('client')}>Client details <Icon n={sec.client ? 'down' : 'chev'} /></button>
      {sec.client && (
        <div className="dl">
          <b>{cname(c)}</b>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{(c.tags || []).map((t) => <Tag key={t} kind="t-client">{t}</Tag>)}</div>
          <span>{c.phone}</span><span>{c.email}</span><span>{c.addr}</span>
        </div>
      )}
      <button className="sec" onClick={() => toggle('patient')}>Patient details <Icon n={sec.patient ? 'down' : 'chev'} /></button>
      {sec.patient && (
        <div className="dl">
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{(p.alerts || []).map((t) => <Tag key={t} kind="t-alert">{t}</Tag>)}</div>
          <span>{p.species} ({p.breed}) · {sexCode(p)}</span>
          <span>{ageTxt(p.dob)} ({us(p.dob)})</span>
          {w && <span>{w} kg {trend}</span>}
          <span>Color: {p.color || '-'}</span>
          <small>Latest medications</small>
          {active.length ? active.map((m) => <span key={m.n}>{m.n} · {m.q} <Tag kind="t-soft">{m.st}</Tag></span>) : <span className="muted">None</span>}
          <small>Latest diagnoses</small>
          {(p.dx || []).length ? p.dx.slice(0, 2).map((d) => <span key={d.n} className="chip" style={{ justifySelf: 'start' }}>{d.n}</span>) : <span className="muted">None</span>}
          <small>Upcoming reminders</small>
          {upcoming.length ? upcoming.map((x) => <span key={x.p}>{x.p} <Tag kind="t-soft">{us(x.d)}</Tag></span>) : <span className="muted">None</span>}
        </div>
      )}
      <h4>Main</h4>
      <SL to={`/patient/${p.id}`} icon="eye" label="Health card" on={pathname === `/patient/${p.id}`} />
      <SL to={`/patient/${p.id}/edit`} icon="edit" label="Edit details" on={pathname === `/patient/${p.id}/edit`} />
      <h4>Quick actions</h4>
      <button className="sl" onClick={() => A.addRecord(p.id)}><Icon n="file" />Add record</button>
      <button className="sl" onClick={() => A.newAppt(p.id)}><Icon n="cal" />Add appointment</button>
      <button className="sl" onClick={() => A.message(p.id)}><Icon n="send" />Send message</button>
      <button className="sl" onClick={() => say('Patient files will come with the next batch of screens')}><Icon n="clip" />Patient files</button>
      <button className="sl" onClick={() => say('Documents will come with the next batch of screens')}><Icon n="file" />Documents</button>
    </aside>
  );
}
