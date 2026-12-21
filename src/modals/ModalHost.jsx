import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { STAFF } from '../data/seed.js';
import { bal, cname, day, findC, findP, money, round2, staffOf, us, visitList } from '../lib/utils.js';
import { Av, Icon, Modal, Opts } from '../components/ui.jsx';
import AppointmentModal, { patientMatches, ResultList } from './AppointmentModal.jsx';

export default function ModalHost() {
  const { modal, setModal } = useStore();
  if (!modal) return null;
  const close = () => setModal(null);
  const M = { appt: null, recent: RecentRecords, newrec: NewRecord, owner: ChangeOwner, pay: Payment, msg: Message, csv: CsvExport, prompt: Prompt, search: Search }[modal.t];
  if (modal.t === 'appt') return <AppointmentModal initialPid={modal.pid} onClose={close} />;
  return M ? <M m={modal} close={close} /> : null;
}

function RecentRecords({ m, close }) {
  const { db, setModal } = useStore();
  const nav = useNavigate();
  const p = findP(db, m.pid);
  const L = db.records.filter((r) => r.pid === p.id && r.status !== 'closed' && r.d >= day(-1));
  return (
    <Modal title="Recently created records" onClose={close} footer={<button className="btn pri" onClick={() => setModal({ t: 'newrec', pid: p.id })}>Add record</button>}>
      <p style={{ marginTop: 0 }}>{p.name} has {L.length} open record{L.length > 1 ? 's' : ''} from the last 2 days. Continue one, or start a new one?</p>
      {L.map((r) => (
        <div key={r.id} className="rec" style={{ '--c': '#f2a93b', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}><b>{r.type}</b><div className="sm">{us(r.d)} · <span className="pill st-requested">{r.status === 'draft' ? 'Draft' : 'Opened'}</span></div></div>
          <Av s={staffOf(r.vet)} /><span className="sm">{staffOf(r.vet).name}</span>
          <button className="btn sm" onClick={() => { close(); nav(`/patient/${p.id}`); }}>Continue SOAP</button>
        </div>
      ))}
    </Modal>
  );
}

function NewRecord({ m, close }) {
  const { db, update, say } = useStore();
  const nav = useNavigate();
  const p = findP(db, m.pid);
  const visits = visitList(db);
  const [type, setType] = useState(visits.includes('Sick visit') ? 'Sick visit' : visits[0]);
  const [vet, setVet] = useState(1);
  const create = () => {
    const id = Math.max(...db.records.map((x) => x.id)) + 1;
    update((d) => { d.records.unshift({ id, pid: p.id, type, status: 'draft', d: day(0), vet: +vet }); });
    say(`Draft record #${id} created for ${p.name}`);
    close();
    nav(`/patient/${p.id}`);
  };
  return (
    <Modal title="New record" onClose={close} footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn pri" onClick={create}>Create draft</button></>}>
      <label className="f">Record type<select value={type} onChange={(e) => setType(e.target.value)}><Opts list={visits} /></select></label>
      <label className="f" style={{ marginTop: 12 }}>Veterinarian<select value={vet} onChange={(e) => setVet(e.target.value)}><Opts list={STAFF.map((s) => [s.id, s.name])} /></select></label>
      <p className="muted sm">Creates a draft SOAP record for {p.name}. The SOAP editor comes with the next batch of screens.</p>
    </Modal>
  );
}

function ChangeOwner({ m, close }) {
  const { db, update, say } = useStore();
  const p = findP(db, m.pid);
  const others = db.clients.filter((c) => c.id !== p.client);
  const [owner, setOwner] = useState(others[0]?.id);
  const save = () => {
    update((d) => { findP(d, p.id).client = +owner; }, true);
    say(`${p.name} now belongs to ${cname(findC(db, owner))}`, true);
    close();
  };
  return (
    <Modal title="Change owner" onClose={close} footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn pri" onClick={save}>Change owner</button></>}>
      <p style={{ marginTop: 0 }}>Move <b>{p.name}</b> from {cname(findC(db, p.client))} to:</p>
      <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="New owner"><Opts list={others.map((c) => [c.id, `${cname(c)} · ${c.phone}`])} /></select>
      <p className="hint">Records and invoices stay with the patient; open invoices stay with the previous owner.</p>
    </Modal>
  );
}

function Payment({ m, close }) {
  const { db, update, say } = useStore();
  const c = findC(db, m.cid);
  const credit = m.kind === 'credit';
  const [amt, setAmt] = useState(credit ? '25.00' : bal(c).toFixed(2));
  const [why, setWhy] = useState('');
  const [method, setMethod] = useState('Card on file •••• 4417');
  const save = () => {
    const a = round2(parseFloat(amt));
    if (!(a > 0)) return;
    if (credit) {
      update((d) => { const x = findC(d, c.id); x.credit = round2((x.credit || 0) + a); });
      say(`Credit note for ${money(a)} issued`);
      return close();
    }
    // apply to the oldest invoice first; anything left over becomes credit
    let left = a;
    const invs = [...(c.inv || [])].sort((x, y) => (x.d < y.d ? -1 : 1)).map((i) => {
      const use = Math.min(left, i.a);
      left = round2(left - use);
      return { ...i, a: round2(i.a - use) };
    }).filter((i) => i.a > 0);
    update((d) => { const x = findC(d, c.id); x.inv = invs; if (left > 0) x.credit = round2((x.credit || 0) + left); });
    say(`Payment of ${money(a)} recorded${left > 0 ? `, ${money(left)} kept as credit` : ''}`);
    close();
  };
  return (
    <Modal title={credit ? 'Issue credit note' : 'Add payment'} onClose={close}
      footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn pri" onClick={save}>{credit ? 'Issue credit' : 'Record payment'}</button></>}>
      <p style={{ marginTop: 0 }}>{cname(c)} · balance {money(bal(c))}</p>
      <label className="f">Amount<input type="number" min="0.01" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} autoFocus /></label>
      {credit ? (
        <label className="f" style={{ marginTop: 12 }}>Reason<input type="text" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Goodwill for wait time" /></label>
      ) : (
        <>
          <label className="f" style={{ marginTop: 12 }}>Method<select value={method} onChange={(e) => setMethod(e.target.value)}><Opts list={['Card on file •••• 4417', 'Cash', 'Check', 'Card terminal']} /></select></label>
          <p className="hint">Payments apply to the oldest invoice first.</p>
        </>
      )}
    </Modal>
  );
}

function Message({ m, close }) {
  const { db, say } = useStore();
  const p = findP(db, m.pid);
  const c = findC(db, p.client);
  const [channel, setChannel] = useState('SMS');
  const [text, setText] = useState(`Hi ${c.first}, this is ${db.clinic.name} about ${p.name}. `);
  return (
    <Modal title="Send message" onClose={close}
      footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn pri" onClick={() => { say(`${channel} logged in the client's communication history (nothing is actually sent)`); close(); }}><Icon n="send" />Log message</button></>}>
      <p style={{ marginTop: 0 }}>To <b>{cname(c)}</b> about {p.name}</p>
      <label className="f">Channel<select value={channel} onChange={(e) => setChannel(e.target.value)}><Opts list={['SMS', 'Email', 'App message']} /></select></label>
      <label className="f" style={{ marginTop: 12 }}>Message<textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>
    </Modal>
  );
}

function CsvExport({ m, close }) {
  const { say } = useStore();
  const copy = () => navigator.clipboard?.writeText(m.csv).then(() => say('Copied to clipboard'), () => say('Copy blocked here; select the text and copy it'));
  const download = () => {
    const url = URL.createObjectURL(new Blob([m.csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'patients.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Modal title="Export patients" onClose={close} footer={<><button className="btn" onClick={download}><Icon n="dl" />Download .csv</button><button className="btn pri" onClick={copy}><Icon n="copy" />Copy CSV</button></>}>
      <p style={{ marginTop: 0 }} className="muted sm">{m.n} rows with the current filters.</p>
      <textarea readOnly rows={10} value={m.csv} style={{ fontSize: 12, whiteSpace: 'pre' }} aria-label="CSV" />
    </Modal>
  );
}

function Prompt({ m, close }) {
  const [v, setV] = useState('');
  const ok = (e) => { e?.preventDefault(); if (!v.trim()) return; m.onOk(v.trim()); close(); };
  return (
    <Modal title={m.title} onClose={close} footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn pri" onClick={ok}>Add</button></>}>
      <form onSubmit={ok}><label className="f">{m.label}<input type="text" autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={m.ph} /></label></form>
    </Modal>
  );
}

function Search({ close }) {
  const { db } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const results = useMemo(() => patientMatches(db, q), [db, q]);
  return (
    <div className="back" style={{ placeItems: 'start center', paddingTop: 90 }} onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal sm" role="dialog" aria-modal="true" aria-label="Search">
        <div className="mb" style={{ paddingTop: 18 }}>
          <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patients and clients" aria-label="Search" />
          <div style={{ marginTop: 8 }}><ResultList q={q} results={results} onPick={(id) => { close(); nav(`/patient/${id}`); }} /></div>
        </div>
      </div>
    </div>
  );
}
