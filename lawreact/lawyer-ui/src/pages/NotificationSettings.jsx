import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { useAdminAccess } from "../hooks/useAdminAccess";

// Admin-only screen to configure the current tenant's SMTP/WhatsApp
// credentials, live - no redeploy needed (see NotificationSettingsController/
// NotificationDispatchService). smtpPassword/whatsappAuthToken are never
// returned by the API; the "...Set" flags just say whether one is already
// configured, and leaving the field blank on save keeps the existing value.
const BLANK = {
  enabled: false,
  emailFrom: "",
  smtpHost: "",
  smtpPort: 587,
  smtpUsername: "",
  smtpPassword: "",
  smtpAuth: true,
  smtpStartTls: true,
  whatsappAccountSid: "",
  whatsappAuthToken: "",
  whatsappFromNumber: "",
};

export default function NotificationSettings() {
  const { checking, allowed } = useAdminAccess();
  const [form, setForm] = useState(BLANK);
  const [smtpPasswordSet, setSmtpPasswordSet] = useState(false);
  const [whatsappAuthTokenSet, setWhatsappAuthTokenSet] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    axiosInstance
      .get("/api/notification-settings")
      .then((res) => {
        const d = res.data;
        setForm({
          enabled: d.enabled,
          emailFrom: d.emailFrom || "",
          smtpHost: d.smtpHost || "",
          smtpPort: d.smtpPort || 587,
          smtpUsername: d.smtpUsername || "",
          smtpPassword: "",
          smtpAuth: d.smtpAuth,
          smtpStartTls: d.smtpStartTls,
          whatsappAccountSid: d.whatsappAccountSid || "",
          whatsappAuthToken: "",
          whatsappFromNumber: d.whatsappFromNumber || "",
        });
        setSmtpPasswordSet(d.smtpPasswordSet);
        setWhatsappAuthTokenSet(d.whatsappAuthTokenSet);
      })
      .catch(() => setMessage({ type: "error", text: "Failed to load current settings." }))
      .finally(() => setLoading(false));
  }, []);

  if (checking) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse dark:text-gray-400">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const set = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    try {
      setSaving(true);
      const res = await axiosInstance.put("/api/notification-settings", {
        ...form,
        smtpPort: form.smtpPort ? Number(form.smtpPort) : null,
      });
      setSmtpPasswordSet(res.data.smtpPasswordSet);
      setWhatsappAuthTokenSet(res.data.whatsappAuthTokenSet);
      setForm((prev) => ({ ...prev, smtpPassword: "", whatsappAuthToken: "" }));
      setMessage({ type: "success", text: "Notification settings updated." });
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to update settings." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-400 animate-pulse dark:text-gray-400">Loading settings…</div>;
  }

  const inputClass =
    "w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500";
  const labelClass = "block text-xs font-bold text-gray-700 dark:text-gray-300";

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Admin / Settings</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Notifications</h1>
        <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">
          SMTP and WhatsApp (Twilio) credentials for this tenant's case notifications.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {message.text && (
          <div className={`p-3 text-xs font-semibold rounded-lg border ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800"
              : "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800"
          }`}>
            {message.type === "success" ? "✅" : "⚠️"} {message.text}
          </div>
        )}

        <label className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-300">
          <input type="checkbox" checked={form.enabled} onChange={set("enabled")} className="rounded" />
          Notifications enabled
        </label>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          <div className="p-4 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email (SMTP)</h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className={labelClass}>From address</label>
              <input type="email" value={form.emailFrom} onChange={set("emailFrom")} placeholder="no-reply@yourfirm.com" className={inputClass} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className={labelClass}>SMTP host</label>
                <input type="text" value={form.smtpHost} onChange={set("smtpHost")} placeholder="smtp.gmail.com" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Port</label>
                <input type="number" value={form.smtpPort} onChange={set("smtpPort")} className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass}>Username</label>
              <input type="text" value={form.smtpUsername} onChange={set("smtpUsername")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Password {smtpPasswordSet && <span className="text-emerald-600 dark:text-emerald-400 font-normal">(currently set)</span>}</label>
              <input type="password" value={form.smtpPassword} onChange={set("smtpPassword")} placeholder={smtpPasswordSet ? "Leave blank to keep current password" : ""} className={inputClass} />
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-300">
                <input type="checkbox" checked={form.smtpAuth} onChange={set("smtpAuth")} className="rounded" /> Auth
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-300">
                <input type="checkbox" checked={form.smtpStartTls} onChange={set("smtpStartTls")} className="rounded" /> STARTTLS
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          <div className="p-4 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">WhatsApp (Twilio)</h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className={labelClass}>Account SID</label>
              <input type="text" value={form.whatsappAccountSid} onChange={set("whatsappAccountSid")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Auth token {whatsappAuthTokenSet && <span className="text-emerald-600 dark:text-emerald-400 font-normal">(currently set)</span>}</label>
              <input type="password" value={form.whatsappAuthToken} onChange={set("whatsappAuthToken")} placeholder={whatsappAuthTokenSet ? "Leave blank to keep current token" : ""} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>WhatsApp from number</label>
              <input type="text" value={form.whatsappFromNumber} onChange={set("whatsappFromNumber")} placeholder="+14155238886" className={inputClass} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-700 dark:disabled:text-gray-500 rounded-lg shadow-xs transition-all"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
