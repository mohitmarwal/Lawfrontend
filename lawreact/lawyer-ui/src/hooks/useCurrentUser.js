import { useEffect, useState } from "react";
import axiosInstance from "../api/axios";
import { getTokenPayload } from "../utils/auth";

// Resolves the full logged-in User record (id, name, role, ...) from the
// JWT's email claim. Used to lock "assigned to" dropdowns down to "myself
// only" for non-admins.
export function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      const email = getTokenPayload()?.sub;
      if (!email) {
        if (!cancelled) {
          setUser(null);
          setLoading(false);
        }
        return;
      }
      try {
        const res = await axiosInstance.get(`/api/users/email/${email}`);
        if (!cancelled) setUser(res.data || null);
      } catch (err) {
        console.error("Could not resolve current user:", err);
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    resolve();
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading };
}
