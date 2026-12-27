/**
 * AccessContext.jsx – remembers whether the caregiver pages are unlocked.
 * This is only kept in memory, so reloading the page locks them again.
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AccessContext = createContext(null);
export const useAccess = () => useContext(AccessContext);

export function AccessProvider({ children }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const unlock = useCallback(() => setIsUnlocked(true), []);
  const lock = useCallback(() => setIsUnlocked(false), []);
  const value = useMemo(() => ({ isUnlocked, unlock, lock }), [isUnlocked, unlock, lock]);
  return <AccessContext value={value}>{children}</AccessContext>;
}
