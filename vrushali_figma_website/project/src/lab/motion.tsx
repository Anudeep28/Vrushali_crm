import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type MotionContextValue = {
  /** True when the lab should suppress non-essential motion (OS preference or lab toggle). */
  reduced: boolean;
  /** The raw OS-level preference, shown in the lab header. */
  systemReduced: boolean;
  setReduced: (reduced: boolean) => void;
};

const MotionContext = createContext<MotionContextValue>({
  reduced: false,
  systemReduced: false,
  setReduced: () => undefined,
});

export function MotionProvider({ children }: { children: ReactNode }) {
  const [systemReduced, setSystemReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [override, setOverride] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setSystemReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const reduced = override ?? systemReduced;
  const value = useMemo(
    () => ({ reduced, systemReduced, setReduced: (next: boolean) => setOverride(next) }),
    [reduced, systemReduced],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotion() {
  return useContext(MotionContext);
}
