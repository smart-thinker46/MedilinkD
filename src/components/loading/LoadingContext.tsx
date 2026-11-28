import React, { createContext, useContext, useState, useRef, useEffect, ReactNode } from 'react';

interface LoadingState {
  // map of loader IDs to active count
  [id: string]: number;
}

interface LoadingContextProps {
  loading: LoadingState;
  show: (id: string) => void;
  hide: (id: string) => void;
}

const LoadingContext = createContext<LoadingContextProps | undefined>(undefined);

// Maximum duration any loader overlay is allowed to stay active before auto-clearing (safety circuit)
const MAX_LOADER_TIMEOUT_MS = 6000;

export const LoadingProvider = ({ children }: { children: ReactNode }) => {
  const [loading, setLoading] = useState<LoadingState>({});
  const timeoutMap = useRef<Map<string, number>>(new Map());

  const hide = (id: string) => {
    const existingTimer = timeoutMap.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      timeoutMap.current.delete(id);
    }
    setLoading((prev) => {
      const current = prev[id] ?? 0;
      if (current <= 1) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: current - 1 };
    });
  };

  const show = (id: string) => {
    // Clear previous auto-hide timer for this id if any
    const existingTimer = timeoutMap.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    // Set auto-hide safety timeout so no screen can be stuck in infinite loading
    const timer = window.setTimeout(() => {
      timeoutMap.current.delete(id);
      setLoading((prev) => {
        if (!prev[id]) return prev;
        const { [id]: _, ...rest } = prev;
        return rest;
      });
    }, MAX_LOADER_TIMEOUT_MS);

    timeoutMap.current.set(id, timer);

    setLoading((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  useEffect(() => {
    return () => {
      timeoutMap.current.forEach((t) => window.clearTimeout(t));
      timeoutMap.current.clear();
    };
  }, []);

  return (
    <LoadingContext.Provider value={{ loading, show, hide }}>
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoadingContext = () => {
  const ctx = useContext(LoadingContext);
  if (!ctx) throw new Error('useLoadingContext must be used within LoadingProvider');
  return ctx;
};

