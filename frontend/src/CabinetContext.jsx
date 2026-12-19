import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const CabinetContext = createContext({
  onPatientsClick: null,
  onAppointmentsClick: null,
  registerHandlers: () => {},
});

export function CabinetProvider({ children }) {
  const [handlers, setHandlers] = useState({
    onPatientsClick: null,
    onAppointmentsClick: null,
  });

  const registerHandlers = useCallback((next) => {
    setHandlers((prev) => ({ ...prev, ...next }));
  }, []);

  const value = useMemo(
    () => ({
      ...handlers,
      registerHandlers,
    }),
    [handlers, registerHandlers]
  );

  return (
    <CabinetContext.Provider value={value}>{children}</CabinetContext.Provider>
  );
}

export function useCabinet() {
  return useContext(CabinetContext);
}
