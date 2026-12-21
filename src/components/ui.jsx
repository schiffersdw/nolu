import { useEffect, useRef, useState } from 'react';

const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  dollar: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2s1.2 1.9 3 2.3 3 1 3 2.3-1.3 2.2-3 2.2c-1.4 0-2.5-.6-3.1-1.6M12 6v1.5M12 16.5V18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5L19 7"/>', chev: '<path d="M9 6l6 6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
  dots: '<path d="M12 5h.01M12 12h.01M12 19h.01"/>',
  paw: '<circle cx="6.5" cy="10" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><circle cx="9.5" cy="5.8" r="1.7"/><circle cx="14.5" cy="5.8" r="1.7"/><path d="M12 12.5c-3 0-5.5 3.4-5.5 5.2 0 1.4 1.3 2 2.6 2 1.2 0 1.8-.6 2.9-.6s1.7.6 2.9.6c1.3 0 2.6-.6 2.6-2 0-1.8-2.5-5.2-5.5-5.2z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19c1-3.5 3.6-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.3 2.3 3.8 5"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>', send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15 7.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>', archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>', cart: '<path d="M3 4h2l2.5 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.01"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', screen: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', sort: '<path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3"/>',
  cols: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>', mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  merge: '<path d="M6 3v6a6 6 0 0 0 6 6h6M15 12l3 3-3 3M6 21v-4"/>', up2: '<path d="M12 20V6M6 12l6-6 6 6M5 3h14"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>', flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
};

export const Icon = ({ n, c = '' }) => (
  <svg className={`i ${c}`} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: I[n] || '' }} />
);

export const Logo = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#e0532f" />
    <path d="M10 23v-9.5a6 6 0 0 1 12 0V23" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="23.6" cy="8.4" r="2.5" fill="#ffd3c5" />
  </svg>
);

export const Av = ({ s }) => <span className="av" style={{ '--c': s.c }} title={s.name}>{s.ini}</span>;
export const Pav = ({ p, lg }) => <span className={`pav ${lg ? 'lg' : ''}`} title={p?.species}><Icon n="paw" /></span>;

/** <option> list from ['a','b'] or [[value,label], ...] */
export const Opts = ({ list }) =>
  list.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return <option key={String(v)} value={v}>{l}</option>;
  });

export const Toggle = ({ checked, onChange, label, children, className = '' }) => (
  <label className={`sw ${className}`}>
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
    {children}
  </label>
);

export const Tag = ({ kind, children, onRemove }) => (
  <span className={`tag ${kind}`}>
    {children}
    {onRemove && <button type="button" onClick={onRemove} aria-label="Remove"><Icon n="x" /></button>}
  </span>
);

/** Button + popover that closes on outside click, Escape, or (by default) any button inside */
export function Menu({ label, buttonClass = 'ib sm', button, align = 'r', closeOnClick = true, style, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="rel" ref={ref}>
      <button type="button" className={buttonClass} aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {button ?? <Icon n="dots" c="dot" />}
      </button>
      {open && (
        <div className={`popm ${align}`} style={style} onClick={(e) => { if (closeOnClick && e.target.closest('button')) close(); }}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}

export function Modal({ title, onClose, size = 'sm', footer, children, labelledBy }) {
  return (
    <div className="back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={labelledBy || title}>
        {title && (
          <div className="mh">
            <h2>{title}</h2>
            <span className="sp" />
            <button className="ib" onClick={onClose} aria-label="Close"><Icon n="x" /></button>
          </div>
        )}
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>
  );
}

export const Placeholder = ({ title, text, icon = 'box', onBack }) => (
  <section className="card ph">
    <Icon n={icon} />
    <h2 style={{ fontSize: 20 }}>{title}</h2>
    <p className="muted" style={{ maxWidth: 460, margin: 0 }}>{text}</p>
    {onBack && <button className="btn" onClick={onBack}>Back to Home</button>}
  </section>
);
