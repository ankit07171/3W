import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const RewardsContext = createContext({ rewards: null });
export const useRewards = () => useContext(RewardsContext);

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

export function RewardsProvider({ children }) {
  const { user } = useAuth();
  const [rewards, setRewards] = useState(null);

  const refresh = useCallback(() => {
    if (user) api.rewards(startOfToday()).then(setRewards).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) {
      setRewards(null);
      return undefined;
    }
    refresh();
    let timer;
    const onActivity = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 400);
    };
    window.addEventListener('pulse:activity', onActivity);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pulse:activity', onActivity);
    };
  }, [user, refresh]);

  const value = useMemo(() => ({ rewards, refresh }), [rewards, refresh]);
  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}
