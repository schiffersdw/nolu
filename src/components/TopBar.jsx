import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { Icon, Logo, Menu } from './ui.jsx';

const NAV = [
  ['/', null, 'Home'], ['/patients', 'Patients'], ['/flowboard', 'Flowboard'], ['/calendar', 'Calendar'],
  ['/whiteboard', 'Whiteboard'], ['/inventory', 'Inventory'], ['/counter', 'Counter sale'], ['/reports', 'Reports'],
];

export default function TopBar({ onToggleSide }) {
  const { db, update, say, setModal, setDrawer } = useStore();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const unread = db.bell.filter((b) => !b.r).length;
  const group = pathname.startsWith('/patient') || pathname === '/new-patients' ? '/patients' : pathname;
  const readAll = () => update((d) => d.bell.forEach((b) => { b.r = 1; }));

  return (
    <header className="top">
      <button className="ib" onClick={onToggleSide} aria-label="Toggle menu"><Icon n="menu" /></button>
      <Link className="brand" to="/"><Logo /><b>Nolu</b></Link>
      <nav className="nav" aria-label="Modules">
        {NAV.map(([to, label, aria]) => (
          <Link key={to} to={to} className={group === to ? 'on' : ''} aria-label={aria}>
            {label ?? <Icon n="home" />}
          </Link>
        ))}
      </nav>
      <div className="tools">
        <button className="assist" onClick={() => setDrawer((o) => !o)}><Icon n="spark" /><span>Assist</span></button>
        <button className="ib opt" aria-label="Dictation" onClick={() => say('Dictation needs a microphone, which this replica does not use')}><Icon n="mic" /></button>
        <Menu label="Notifications" buttonClass="ib" closeOnClick={false} style={{ width: 'min(340px,90vw)' }}
          button={<><Icon n="bell" />{unread > 0 && <i className="badge">{unread}</i>}</>}>
          {(close) => (
            <>
              <div style={{ display: 'flex', alignItems: 'center', padding: '6px 10px' }}>
                <b>Notifications</b><span className="sp" />
                <button className="link sm" onClick={readAll}>Mark all read</button>
              </div>
              {db.bell.map((b, i) => (
                <div key={i} className="mi" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                  {b.r ? <Icon n="check" /> : <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--acc)', margin: '7px 5px' }} />}
                  <div><div style={{ fontWeight: b.r ? 500 : 700 }}>{b.t}</div><div className="muted sm">{b.w}</div></div>
                </div>
              ))}
              <button className="mi" style={{ justifyContent: 'center', color: 'var(--blue)', fontWeight: 700 }} onClick={() => { close(); nav('/notifications'); }}>See all</button>
            </>
          )}
        </Menu>
        <button className="ib" aria-label="Search" onClick={() => setModal({ t: 'search' })}><Icon n="search" /></button>
        <div className="opt">
          <Menu label="Payments" buttonClass="ib" button={<Icon n="dollar" />} style={{ width: 260, padding: 14 }}>
            <b>Card terminal</b>
            <p className="muted sm" style={{ margin: '6px 0 10px' }}>No terminal paired in this replica. Payments are recorded from a client's card.</p>
            <button className="btn sm" onClick={() => nav('/counter')}>Open counter sale</button>
          </Menu>
        </div>
        <Menu label="Account" buttonClass="me" button={<>{db.me.first[0]}{db.me.last[0]}</>}>
          <div style={{ padding: '8px 10px' }}>
            <b>{db.me.title} {db.me.first} {db.me.last}</b>
            <div className="muted sm">{db.clinic.name}</div>
          </div>
          <button className="mi" onClick={() => nav('/settings/profile')}><Icon n="user" />My profile</button>
          <button className="mi" onClick={() => nav('/settings/clinic')}><Icon n="gear" />Clinic settings</button>
          <button className="mi" onClick={() => nav('/settings/team')}><Icon n="users" />Team</button>
          <button className="mi" onClick={() => say('Sign out is disabled in this replica')}><Icon n="x" />Sign out</button>
        </Menu>
      </div>
    </header>
  );
}
