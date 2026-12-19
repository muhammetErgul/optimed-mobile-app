import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

/** True unless the device reports that it is offline (unknown is treated as online). */
export function useIsOnline(): boolean {
  const [isOnline, setIsOnline] = useState(true);
  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });
  }, []);
  return isOnline;
}
