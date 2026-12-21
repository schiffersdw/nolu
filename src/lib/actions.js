import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { day, findP, cname, findC } from './utils.js';

/** Actions shared by several screens (row menus, quick actions, schedule). */
export function useActions() {
  const { db, update, say, setModal } = useStore();
  const nav = useNavigate();
  return {
    openPatient: (id) => nav(`/patient/${id}`),
    editPatient: (id) => nav(`/patient/${id}/edit`),
    addPatient: (clientId) => nav(clientId ? `/patient/new?client=${clientId}` : '/patient/new'),
    newAppt: (pid = null) => setModal({ t: 'appt', pid }),
    message: (pid) => setModal({ t: 'msg', pid }),
    changeOwner: (pid) => setModal({ t: 'owner', pid }),
    addRecord: (pid) => {
      const open = db.records.filter((r) => r.pid === +pid && r.status !== 'closed' && r.d >= day(-1));
      setModal(open.length ? { t: 'recent', pid: +pid } : { t: 'newrec', pid: +pid });
    },
    archive: (pid) => {
      const p = findP(db, pid);
      update((d) => { const x = findP(d, pid); x.active = !x.active; }, true);
      say(`${p.name} ${p.active ? 'archived' : 'restored'}`, true);
    },
    ownerName: (pid) => cname(findC(db, findP(db, pid).client)),
  };
}
