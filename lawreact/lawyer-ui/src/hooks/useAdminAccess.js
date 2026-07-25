import { useEffect, useState } from "react";
import axiosInstance from "../api/axios";
import { getTokenPayload } from "../utils/auth";

// Resolves whether the current user is admin, tolerating tokens issued
// before the JWT carried a `role` claim: if the claim is present, this
// resolves instantly (no request); if it's missing, it falls back to
// looking the user up by email so a stale cached token doesn't wrongly and
// silently lock an actual admin out of admin-only pages/nav until they
// happen to log out and back in.
export function useAdminAccess() {
  const [state, setState] = useState(() => {
    const role = getTokenPayload()?.role;
    if (role) {
      return { checking: false, allowed: role.toLowerCase() === "admin" };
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
        if (!cancelled) setState({ checking: false, allowed: role.toLowerCase() === "admin" });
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
