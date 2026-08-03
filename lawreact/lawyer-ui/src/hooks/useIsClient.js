import { useEffect, useState } from "react";
import axiosInstance from "../api/axios";
import { getTokenPayload } from "../utils/auth";

// Same fast-path/fallback shape as useAdminAccess, resolving whether the
// current user is a client login (scoped to their own case(s) only).
export function useIsClient() {
  const [state, setState] = useState(() => {
    const role = getTokenPayload()?.role;
    if (role) {
      return { checking: false, allowed: role.toLowerCase() === "client" };
    }
    return { checking: true, allowed: false };
  });

  useEffect(() => {
    if (!state.checking) return;
    let cancelled = false;

    const verify = async () => {
      const email = getTokenPayload()?.sub;
      if (!email) {
        if (!cancelled) setState({ checking: false, allowed: false });
        return;
      }
      try {
        const res = await axiosInstance.get(`/api/users/email/${email}`);
        const role = res.data?.role || "";
        if (!cancelled) setState({ checking: false, allowed: role.toLowerCase() === "client" });
      } catch {
        if (!cancelled) setState({ checking: false, allowed: false });
      }
    };

    verify();
    return () => {
      cancelled = true;
    };
  }, [state.checking]);

  return state;
}
