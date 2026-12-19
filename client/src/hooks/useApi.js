import { useEffect, useEffectEvent, useState } from 'react';

export function useApi(call, deps) {
  const key = JSON.stringify(deps);
  const [state, setState] = useState({ key: null, data: null, error: null });
  const runCall = useEffectEvent(call); 

  useEffect(() => {
    let current = true;
    runCall().then(
      (data) => current && setState({ key, data, error: null }),
      (error) => current && setState({ key, data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [key]);

  return { data: state.data, error: state.error, loading: state.key !== key };
}