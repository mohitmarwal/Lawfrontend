import React from "react";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const isAuthenticated = !!localStorage.getItem("token");

  // If unauthorized, intercept execution contexts back to entry form layer
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}