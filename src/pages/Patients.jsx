import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { useActions } from '../lib/actions.js';
import { ageOf, ageTxt, cname, day, findC, isNew, sexCode, t12, tally, toCSV, us } from '../lib/utils.js';
import { Icon, Menu, Opts, Pav, Tag, Toggle } from '../components/ui.jsx';

const PALETTE = ['#2f6fd6', '#e0532f', '#f2a93b', '#7c5cc4', '#18885a', '#c2367a'];
const OPTIONAL_COLS = [['color', 'Color'], ['ids', 'Patient IDs'], ['contact', 'Contact info'], ['created', 'Created'], ['next', 'Next appointment']];

function Donut({ title, counts }) {
  const total = counts.reduce((s, c) => s + c[1], 0) || 1;
  let offset = 0;
  return (
    <div className="dn">
      <h3>{title}</h3>
      <ul className="leg">
        {counts.map(([l, n], i) => (
          <li key={l}><i style={{ background: PALETTE[i % 6] }} />{l} — {n} ({((n / total) * 100).toFixed(1)}%)</li>
        ))}
      </ul>
      <svg viewBox="0 0 42 42" role="img" aria-label={`${title} breakdown`}>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--soft)" strokeWidth="6" />
        {counts.map(([l, n], i) => {
          const len = (n / total) * 100;
          const el = <circle key={l} cx="21" cy="21" r="15.9155" fill="none" stroke={PALETTE[i % 6]} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - offset} />;
          offset += len;
          return el;
        })}
        <text x="21" y="23.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="currentColor">{total}</text>
      </svg>
    </div>
  );
}

export default function Patients({ onlyNew = false }) {
  const { db, setModal } = useStore();
  const A = useActions();
  const [stats, setStats] = useState(true);
  const [activeOnly, setActiveOnly] = useState(true);
  const [q, setQ] = useState('');
  const [species, setSpecies] = useState('');
  const [sex, setSex] = useState('');
  const [sort, setSort] = useState(['created', -1]);
  const [cols, setCols] = useState({ color: true, ids: true, contact: true, created: true, next: true });

  const base = db.patients.filter((p) => !activeOnly || p.active);
  const list = useMemo(() => {
    const qq = q.toLowerCase();
    let L = db.patients.filter((p) => (!activeOnly || p.active) && (!onlyNew || isNew(p)) && (!species || p.species === species) && (!sex || p.sex === sex));
    if (qq) L = L.filter((p) => { const c = findC(db, p.client); return [p.name, p.breed, p.species, cname(c), c.email, c.phone, p.chip, 'nl-' + p.id].join(' ').toLowerCase().includes(qq); });
    const [k, dir] = sort;
    const key = { name: (p) => p.name, species: (p) => p.species + p.breed, sex: (p) => p.sex, dob: (p) => p.dob, client: (p) => cname(findC(db, p.client)), created: (p) => p.created, color: (p) => p.color || '' }[k];
    return [...L].sort((a, b) => (key(a) < key(b) ? -dir : key(a) > key(b) ? dir : 0));
  }, [db, q, activeOnly, onlyNew, species, sex, sort]);

  const ages = tally(base, (p) => { const y = ageOf(p.dob).y; return y < 1 ? 'Up to a year' : y <= 7 ? '1 to 7 years' : 'Over 7 years'; });
  const sortBy = (k) => setSort(([sk, d]) => (sk === k ? [k, -d] : [k, 1]));
  const Th = ({ k, children }) => <th><button onClick={() => sortBy(k)}>{children}<Icon n="sort" /></button></th>;

  return (
    <section className="card">
      <div className="ch">
        <h2>{onlyNew ? 'New patients' : 'Patients'}</h2>
        {onlyNew && <span className="muted sm">added in the last 30 days</span>}
        <span className="sp" />
        <Toggle checked={stats} onChange={setStats}>Show stats</Toggle>
        <button className="btn pri" onClick={() => A.addPatient()}><Icon n="plus" />Add patient</button>
      </div>

      {stats && (
        <div className="stats">
          <div className="sh">
            <b className="sm muted">Statistics</b><span className="sp" />
            <label className="ck sm"><input type="radio" name="act" checked={!activeOnly} onChange={() => setActiveOnly(false)} />Show all</label>
            <label className="ck sm"><input type="radio" name="act" checked={activeOnly} onChange={() => setActiveOnly(true)} />Active only</label>
          </div>
          <div className="dgrid">
            <Donut title="Species" counts={tally(base, (p) => p.species)} />
            <Donut title="Breeds" counts={tally(base, (p) => p.breed).slice(0, 5)} />
            <Donut title="Age" counts={ages} />
            <Donut title="Reproductive status" counts={tally(base, sexCode)} />
          </div>
        </div>
      )}

      <details className="filters">
        <summary>Filters</summary>
        <div className="fl">
          <label className="f">Search<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Patient, client, phone, email, microchip, #NL-ID" /></label>
          <label className="f">Species<select value={species} onChange={(e) => setSpecies(e.target.value)}><option value="">All species</option><Opts list={[...new Set(db.patients.map((p) => p.species))]} /></select></label>
          <label className="f">Sex<select value={sex} onChange={(e) => setSex(e.target.value)}><option value="">Any</option><Opts list={['Male', 'Female']} /></select></label>
        </div>
      </details>

      <div className="rbar">
        Results <span style={{ color: 'var(--ink)' }}>{list.length}</span>
        <Menu label="Edit columns" align="l" buttonClass="btn ghost sm" closeOnClick={false} style={{ padding: '10px 14px', display: 'grid', gap: 6 }}
          button={<><Icon n="cols" />Edit columns ({Object.values(cols).filter(Boolean).length + 5})</>}>
          {OPTIONAL_COLS.map(([k, l]) => (
            <label key={k} className="ck"><input type="checkbox" checked={cols[k]} onChange={(e) => setCols((c) => ({ ...c, [k]: e.target.checked }))} />{l}</label>
          ))}
        </Menu>
        <span className="sp" />
        <button className="btn ghost sm" onClick={() => setModal({ t: 'csv', csv: toCSV(db, list), n: list.length })}><Icon n="dl" />Export CSV</button>
      </div>

      <div className="scroll">
        <table className="pt">
          <thead>
            <tr>
              <th>#</th><Th k="name">Patient</Th><Th k="species">Species</Th><Th k="sex">Sex</Th><Th k="dob">Date of birth</Th>
              {cols.color && <Th k="color">Color</Th>}{cols.ids && <th>Patient IDs</th>}<Th k="client">Client</Th>
              {cols.contact && <th>Contact info</th>}{cols.created && <Th k="created">Created</Th>}{cols.next && <th>Next appointment</th>}<th />
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={12}><div className="empty"><Icon n="search" c="lg" />No patients match these filters</div></td></tr>}
            {list.map((p) => {
              const c = findC(db, p.client);
              const nx = db.appts.filter((a) => a.pid === p.id && a.d >= day(0) && a.status !== 'Canceled').sort((a, b) => (a.d + a.f).localeCompare(b.d + b.f))[0];
              return (
                <tr key={p.id} className={p.active ? '' : 'arch'}>
                  <td className="muted sm">#NL-{p.id}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <Pav p={p} />
                      <div>
                        <Link className="link" to={`/patient/${p.id}`}>{p.name}</Link>
                        {(p.alerts || []).length > 0 && <div><Tag kind="t-alert">{p.alerts[0]}</Tag></div>}
                        {!p.active && <div className="muted sm">Archived</div>}
                      </div>
                    </div>
                  </td>
                  <td>{p.species}<div className="muted sm">{p.breed}</div></td>
                  <td>{p.sex}<div className="muted sm">{p.repro}</div></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{us(p.dob)}<div className="muted sm">{ageTxt(p.dob)}</div></td>
                  {cols.color && <td>{p.color || '-'}</td>}
                  {cols.ids && <td className="sm">{p.chip ? `Microchip ${p.chip}` : ''}{p.tagno || ''}{!p.chip && !p.tagno ? '-' : ''}</td>}
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <Icon n="user" /> {cname(c)}
                    {(c.tags || []).length > 0 && <div><Tag kind="t-client">{c.tags[0]}</Tag></div>}
                  </td>
                  {cols.contact && <td className="c sm">{c.phone}<br />{c.email}<div className="muted">{c.addr}</div></td>}
                  {cols.created && <td className="sm" style={{ whiteSpace: 'nowrap' }}>{us(p.created)}</td>}
                  {cols.next && <td className="sm" style={{ whiteSpace: 'nowrap' }}>{nx ? <>{us(nx.d)} {t12(nx.f)}<div className="muted">{nx.visit}</div></> : '-'}</td>}
                  <td><PatientMenu p={p} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PatientMenu({ p }) {
  const A = useActions();
  return (
    <Menu label={`Actions for ${p.name}`}>
      <button className="mi" onClick={() => A.addRecord(p.id)}><Icon n="file" />Add record</button>
      <button className="mi" onClick={() => A.newAppt(p.id)}><Icon n="cal" />Add appointment</button>
      <button className="mi" onClick={() => A.message(p.id)}><Icon n="mail" />Add communication</button>
      <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '4px 0' }} />
      <button className="mi" onClick={() => A.editPatient(p.id)}><Icon n="edit" />Edit patient</button>
      <button className="mi" onClick={() => A.changeOwner(p.id)}><Icon n="swap" />Change owner</button>
      <button className={`mi ${p.active ? 'bad' : ''}`} onClick={() => A.archive(p.id)}><Icon n="archive" />{p.active ? 'Archive patient' : 'Restore patient'}</button>
    </Menu>
  );
}
