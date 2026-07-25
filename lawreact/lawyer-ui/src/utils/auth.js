// Decodes the JWT payload without a network round-trip. The backend never
// trusts this for authorization (JwtAuthFilter re-derives role from the
// User row every request) — this is purely for fast UI decisions like
// hiding nav items the user isn't allowed to use anyway.
export function getTokenPayload() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      window.atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function getCurrentUserRole() {
  return getTokenPayload()?.role || null;
}

// Fails closed: an unknown/missing role is treated as non-admin.
export function isAdmin() {
  const role = getCurrentUserRole();
  return !!role && role.toLowerCase() === "admin";
}
