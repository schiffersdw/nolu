import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { makeSeed } from './data/seed.js';

const StoreCtx = createContext(null);

/**
 * App-wide state: the clinic "database" (in memory), the open modal,
 * the Assist drawer and the toast. `update(fn, undoable)` clones the db,
 * lets `fn` mutate the clone, and optionally keeps a snapshot for Undo.
 */
export function StoreProvider({ children }) {
  const [db, setDb] = useState(makeSeed);
  const [modal, setModal] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState(null);
  const undoRef = useRef(null);
  const timer = useRef();

  const update = useCallback((fn, undoable = false) => {
    setDb((prev) => {
      if (undoable) undoRef.current = prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const say = useCallback((m, undoable = false) => {
    setToast({ m, undoable });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), undoable ? 6000 : 3500);
  }, []);

  const undo = useCallback(() => {
    if (undoRef.current) setDb(undoRef.current);
    undoRef.current = null;
    setToast(null);
  }, []);

  const value = useMemo(
    () => ({ db, update, say, undo, toast, modal, setModal, drawer, setDrawer }),
    [db, update, say, undo, toast, modal, drawer]
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);
