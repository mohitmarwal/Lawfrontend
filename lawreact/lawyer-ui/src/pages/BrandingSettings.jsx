import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { useAdminAccess } from "../hooks/useAdminAccess";

// Admin-only screen to rename/rebrand the current tenant - firm name, an
// optional header tagline, and the logo shown in the sidebar/landing page/
// invoice letterhead (see useTenantBranding). Backed by GET/PUT /api/branding
// (TenantBrandingController) - scoped automatically to whichever tenant the
// logged-in admin's own subdomain resolves to.
export default function BrandingSettings() {
  const { checking, allowed } = useAdminAccess();
  const [firmName, setFirmName] = useState("");
  const [headerTagline, setHeaderTagline] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    axiosInstance
      .get("/api/branding")
      .then((res) => {
        setFirmName(res.data.firmName || "");
        setHeaderTagline(res.data.headerTagline || "");
        if (res.data.logoContentType) {
          setLogoPreview(`${axiosInstance.defaults.baseURL}/api/branding/logo`);
        }
      })
      .catch(() => setMessage({ type: "error", text: "Failed to load current branding." }))
      .finally(() => setLoading(false));
  }, []);

  if (checking) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse dark:text-gray-400">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setLogoFile(file);
    if (file) setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!firmName.trim()) {
      setMessage({ type: "error", text: "Firm name cannot be empty." });
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("firmName", firmName.trim());
      if (headerTagline.trim()) formData.append("headerTagline", headerTagline.trim());
      if (logoFile) formData.append("logo", logoFile);

      await axiosInstance.put("/api/branding", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessage({ type: "success", text: "Branding updated. Refresh other tabs to see it everywhere." });
      setLogoFile(null);
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to update branding." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse dark:text-gray-400">Loading branding…</div>;
  }

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Admin / Settings</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Branding</h1>
        <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">
          Firm name and logo shown across the sidebar, landing page, and invoice letterhead for this tenant.
        </p>
      </div>

      <div className="max-w-xl bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="p-4 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Firm Details</h2>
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
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Firm Name *</label>
            <input
              type="text"
              required
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Header Tagline</label>
            <input
              type="text"
              value={headerTagline}
              onChange={(e) => setHeaderTagline(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Logo</label>
            {logoPreview && (
              <img src={logoPreview} alt="Current logo" className="h-16 w-16 object-contain border border-gray-200 dark:border-gray-600 rounded-lg p-1 mb-2 bg-white" />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="w-full text-xs text-gray-600 dark:text-gray-300 file:mr-3 file:px-3 file:py-2 file:text-xs file:font-bold file:bg-purple-50 file:text-purple-700 file:border-0 file:rounded-lg dark:file:bg-purple-900/40 dark:file:text-purple-300"
            />
            <p className="text-[11px] text-gray-400 dark:text-gray-400">PNG/JPG recommended. Leave blank to keep the current logo.</p>
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-700 flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500 rounded-lg shadow-xs transition-all"
            >
              {saving ? "Saving..." : "Save Branding"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
