import { useEffect, useState } from "react";
import axiosInstance from "../api/axios";

const DEFAULT_BRANDING = { firmName: "Matterly", headerTagline: null, logoUrl: null };

// Fetches the current tenant's branding (firm name + logo) from the
// no-auth /api/public/branding endpoint - the tenant itself is resolved
// server-side from the request's Host header (see TenantResolutionFilter),
// so this works identically pre- and post-login, on every subdomain.
// Falls back to the "Matterly" product name/no logo on any error, so a
// slow/failed request never leaves the UI blank.
export function useTenantBranding() {
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    axiosInstance
      .get("/api/public/branding")
      .then((res) => {
        if (cancelled) return;
        const { firmName, headerTagline, hasLogo } = res.data || {};
        setBranding({
          firmName: firmName || DEFAULT_BRANDING.firmName,
          headerTagline: headerTagline || null,
          logoUrl: hasLogo ? `${axiosInstance.defaults.baseURL}/api/public/branding/logo` : null,
        });
      })
      .catch(() => {
        if (!cancelled) setBranding(DEFAULT_BRANDING);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { ...branding, loading };
}
