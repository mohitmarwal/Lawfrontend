import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [userName, setUserName] = useState("Adv. Saurabh Sarda");

  const requirements = {
    length: formData.newPassword.length >= 8,
    mixed: /[A-Za-z]/.test(formData.newPassword) && /[0-9\W]/.test(formData.newPassword),
    match: formData.newPassword && formData.newPassword === formData.confirmPassword,
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserName(payload.name || "Adv. Saurabh Sarda");
      } catch (e) {}
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleResetForm = () => {
    setFormData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setMessage({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!requirements.length || !requirements.mixed || !requirements.match) {
      setMessage({ type: "error", text: "Please satisfy all password complexity and matching constraints." });
      return;
    }

    try {
      setLoading(true);

      // Get email from JWT
      const token = localStorage.getItem("token");
      const payload = JSON.parse(atob(token.split('.')[1]));
      const email = payload.sub || payload.email;

      await axiosInstance.post("/auth/account/change-password", {
        email: email,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setMessage({ type: "success", text: "Password updated successfully!" });
      setFormData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      console.error(err);
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to change password. Please check your current password.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Account / Security</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Change Password</h1>
        <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Signed in as <span className="font-bold text-purple-950 dark:text-purple-400">{userName}</span></p>
      </div>

      <div className="max-w-xl bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="p-4 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Update Credentials</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {message.text && (
            <div className={`p-3 text-xs font-semibold rounded-lg border ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800"
            }`}>
              {message.type === "success" ? "✅" : "⚠️"} {message.text}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Current Password *</label>
            <input
              type="password"
              name="currentPassword"
              required
              value={formData.currentPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">New Password *</label>
            <input
              type="password"
              name="newPassword"
              required
              value={formData.newPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono"
            />
            <p className="text-[11px] text-gray-400 dark:text-gray-400 leading-normal">
              Use 8+ characters with a mix of letters, numbers, and symbols.
            </p>

            {formData.newPassword && (
              <div className="pt-1 flex gap-4 text-[10px] font-bold">
                <span className={requirements.length ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400 dark:text-gray-400"}>
                  {requirements.length ? "✓" : "○"} 8+ Characters
                </span>
                <span className={requirements.mixed ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400 dark:text-gray-400"}>
                  {requirements.mixed ? "✓" : "○"} Letters & Mixed Types
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Confirm New Password *</label>
            <input
              type="password"
              name="confirmPassword"
              required
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono"
            />
            {formData.confirmPassword && (
              <div className="text-[10px] font-bold">
                {requirements.match ? (
                  <span className="text-emerald-600 dark:text-emerald-400">✓ Passwords match</span>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400">× Passwords do not match</span>
                )}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleResetForm}
              disabled={loading}
              className="px-4 py-2 text-xs font-bold text-gray-500 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg transition-all"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={loading || (formData.newPassword && (!requirements.length || !requirements.mixed || !requirements.match))}
              className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500 rounded-lg shadow-xs transition-all"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}