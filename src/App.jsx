import { useEffect, useState } from 'react';
import { matchPath, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from './store.jsx';
import TopBar from './components/TopBar.jsx';
import TasksRail from './components/TasksRail.jsx';
import { ClinicSide, PatientSide, SettingsSide, SETTINGS_PAGES } from './components/Sidebars.jsx';
import { AssistDrawer, Toast } from './components/Overlays.jsx';
import { Placeholder } from './components/ui.jsx';
import ModalHost from './modals/ModalHost.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Patients from './pages/Patients.jsx';
import PatientCard from './pages/PatientCard.jsx';
import PatientEdit from './pages/PatientEdit.jsx';
import { BookingLink, ClinicProfile, MyProfile, NotificationsPage } from './pages/Settings.jsx';

const MODULES = [
  ['flowboard', 'Flowboard', 'board'], ['calendar', 'Calendar', 'cal'], ['whiteboard', 'Whiteboard', 'board'],
  ['inventory', 'Inventory', 'box'], ['counter', 'Counter sale', 'cart'], ['reports', 'Reports', 'chart'], ['chat', 'Chat', 'msg'],
];

export default function App() {
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  const { modal, setModal, drawer, setDrawer, signedIn } = useStore();
  const [sideOpen, setSideOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const patientMatch = matchPath('/patient/:id/*', pathname) || matchPath('/patient/:id', pathname);
  const patientId = patientMatch && patientMatch.params.id !== 'new' ? patientMatch.params.id : null;

  useEffect(() => { setMobileOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!signedIn) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && (modal || drawer)) { setModal(null); setDrawer(false); }
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setModal({ t: 'search' }); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modal, drawer, setModal, setDrawer, signedIn]);

  if (!signedIn) return <><Login /><Toast /></>;

  const toggleSide = () => (window.innerWidth <= 900 ? setMobileOpen((o) => !o) : setSideOpen((o) => !o));
  const side = patientId ? <PatientSide id={patientId} /> : pathname.startsWith('/settings') ? <SettingsSide /> : <ClinicSide />;
  const back = () => nav('/');

  return (
    <>
      <TopBar onToggleSide={toggleSide} />
      <div className={`shell ${sideOpen ? '' : 'noside'} ${mobileOpen ? 'mopen' : ''}`}>
        {side}
        <main className="main" onClick={() => mobileOpen && setMobileOpen(false)}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/new-patients" element={<Patients onlyNew />} />
            <Route path="/patient/new" element={<PatientEdit key={'new' + search} />} />
            <Route path="/patient/:id" element={<PatientCard />} />
            <Route path="/patient/:id/edit" element={<PatientEdit key={pathname} />} />
            <Route path="/settings/profile" element={<MyProfile />} />
            <Route path="/settings/clinic" element={<ClinicProfile />} />
            {SETTINGS_PAGES.map(([k, icon]) => (
              <Route key={k} path={`/settings/${k}`} element={<Placeholder title="Not captured yet" icon="gear" text="This settings page appeared in the menu but not in the screens. Send it over and it gets filled in." onBack={back} />} />
            ))}
            <Route path="/booking-link" element={<BookingLink />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            {MODULES.map(([k, title, icon]) => (
              <Route key={k} path={`/${k}`} element={<Placeholder title={`${title} is next`} icon={icon} text="This module wasn't in the first batch of screens. Send captures of it and it gets built into this same workspace." onBack={back} />} />
            ))}
            <Route path="*" element={<Placeholder title="Page not found" icon="search" text="That address doesn't match any screen." onBack={back} />} />
          </Routes>
        </main>
        {pathname === '/' && <TasksRail />}
      </div>
      <ModalHost />
      <AssistDrawer patientId={patientId} />
      <Toast />
    </>
  );
}
