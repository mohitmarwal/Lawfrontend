import React from "react";
import { Navigate } from "react-router-dom";

function isTokenValid(token) {
  if (!token) return false;
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(
      decodeURIComponent(window.atob(base64).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""))
    );
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  const authenticated = isTokenValid(token);

  if (!authenticated) {
    // Expired or malformed token left over from a previous day's session —
    // clear it so the login page doesn't look like a stale/broken state.
    if (token) localStorage.removeItem("token");
    return <Navigate to="/login" replace />;
  }

  return children;
}
