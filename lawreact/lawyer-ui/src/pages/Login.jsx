import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { getTokenPayload } from "../utils/auth";

export default function Login() {
  // 1. Aligned state keys exactly to match your backend body json payload
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // 2. Updated path to match your working Postman URL configuration exactly
      const response = await axiosInstance.post("/auth/login", credentials);

      const { token } = response.data;

      if (token) {
        localStorage.setItem("token", token);
        const role = getTokenPayload()?.role?.toLowerCase();
        navigate(role === "client" ? "/my-case" : "/dashboard", { replace: true });
      } else {
        setError("Invalid security response token layout parameters.");
      }
    } catch (err) {
      console.error("Authentication Error:", err);
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Authentication failed. Please verify credentials or connection state."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 font-sans px-4">
      <div className="max-w-md w-full space-y-8 p-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">

        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-purple-950 rounded-xl flex items-center justify-center text-2xl shadow-sm">
            ⚖️
          </div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            Law Practice Management
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Sign in to access your dashboard registry</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 dark:bg-red-900/40 dark:border-red-800 rounded-lg text-xs font-medium text-red-700 dark:text-red-300">
            ⚠️ {error}
          </div>
        )}

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Registered Email Address
            </label>
            <input
              type="email"
              name="email" // Must match state key
              required
              value={credentials.email}
              onChange={handleChange}
              placeholder="e.g. rajesh@abhipsa.law"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg text-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Secure Password
            </label>
            <input
              type="password"
              name="password"
              required
              value={credentials.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 rounded-lg text-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 mt-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 shadow-sm"
          >
            {loading ? "Verifying Identity..." : "Sign In to Platform"}
          </button>
        </form>
      </div>
    </div>
  );
}