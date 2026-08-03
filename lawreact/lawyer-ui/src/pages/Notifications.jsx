import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import SuccessfulNotifications from "./SuccesfulNotifications";
import UnsuccessfulNotifications from "./UnsuccessfulNotifications";
import Approved from "./Approved";
import { NEW_UI } from "../config/ui";

const formatDateTime = (value) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
};

const emptyForm = { caseDetails: { id: "" }, channel: "email", recipient: "", message: "" };

export default function Notifications() {
  const [view, setView] = useState("all"); // all | successful | unsuccessful | approved
  const [notifications, setNotifications] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null); // null = create mode
  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);

  const columns = [
    { header: "Case Number", accessor: "caseNumber", render: (row) => row.caseDetails?.caseNumber || "-" },
    { header: "Ref No", accessor: "referenceNo" },
    { header: "Channel", accessor: "channel" },
    { header: "Message Payload", accessor: "message" },
    {
      header: "Dispatched Timestamp",
      accessor: "sentAt",
      render: (row) => formatDateTime(row.sentAt),
    },
    { header: "Delivery Status", accessor: "status" },
  ];

  useEffect(() => {
    fetchNotifications();
    fetchCases();
  }, [page, pageSize]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/notifications/paged", { params: { page, size: pageSize } });
      setNotifications(response.data?.content || []);
      setTotalPages(response.data?.totalPages || 0);
      setTotalElements(response.data?.totalElements || 0);
    } catch (err) {
      console.error("Error loading notifications:", err);
      setError("Unable to load communication logs.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCases = async () => {
    try {
      // Already scoped server-side to "my cases" for non-admins.
      const res = await axiosInstance.get("/api/cases");
      setCases(res.data || []);
    } catch (err) {
      console.error("Error loading cases:", err);
    }
  };

  const openNew = () => {
    setSelectedNotification(null);
    setFormData(emptyForm);
    setIsModalOpen(true);
  };

  const openExisting = (notification) => {
    setSelectedNotification(notification);
    setFormData({
      caseDetails: { id: notification.caseDetails?.id || "" },
      channel: notification.channel || "email",
      recipient: notification.recipient || "",
      message: notification.message || "",
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedNotification(null);
    setFormData(emptyForm);
  };

  const isFailed = (selectedNotification?.status || "").toLowerCase() === "failed";
  const isEditable = !selectedNotification || isFailed;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!formData.caseDetails.id) return alert("Please select a case");
    setSaving(true);
    try {
      if (selectedNotification) {
        // Editing a failed notification: save the corrected fields first.
        await axiosInstance.put(`/api/notifications/${selectedNotification.id}`, formData);
      } else {
        await axiosInstance.post("/api/notifications/send", formData);
      }
      closeModal();
      fetchNotifications();
    } catch (err) {
      console.error(err);
      alert("Failed to send notification.");
    } finally {
      setSaving(false);
    }
  };

  const handleResend = async () => {
    if (!selectedNotification) return;
    setResending(true);
    try {
      // Persist any edits made to recipient/message/channel/case first, then
      // re-dispatch that same notification row.
      await axiosInstance.put(`/api/notifications/${selectedNotification.id}`, formData);
      await axiosInstance.post(`/api/notifications/${selectedNotification.id}/resend`);
      closeModal();
      fetchNotifications();
    } catch (err) {
      console.error(err);
      alert("Failed to resend notification.");
    } finally {
      setResending(false);
    }
  };

  const toolButtonClass = (key) =>
    `px-3 py-1.5 text-xs font-medium rounded-md border ${
      view === key
        ? "bg-purple-700 text-white border-purple-700"
        : "text-gray-700 bg-gray-50 border-gray-200 hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700"
    }`;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Communication Logs</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Automated systemic correspondence history panels.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {NEW_UI && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setView("all")} className={toolButtonClass("all")}>All</button>
              <button onClick={() => setView("successful")} className={toolButtonClass("successful")}>Successful</button>
              <button onClick={() => setView("unsuccessful")} className={toolButtonClass("unsuccessful")}>Unsuccessful</button>
              <button onClick={() => setView("approved")} className={toolButtonClass("approved")}>Approved</button>
            </div>
          )}
          <button onClick={openNew} className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg">
            ➕ New Notification
          </button>
        </div>
      </div>

      {view === "successful" ? (
        <SuccessfulNotifications embedded />
      ) : view === "unsuccessful" ? (
        <UnsuccessfulNotifications embedded />
      ) : view === "approved" ? (
        <Approved embedded />
      ) : (
        <>
          {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

          {loading ? (
            <div className="p-8 text-center text-gray-400 text-sm animate-pulse dark:text-gray-400">
              Loading notifications...
            </div>
          ) : (
            <>
              <DataTable columns={columns} data={notifications} onAction={openExisting} />
              <Pagination
                page={page}
                totalPages={totalPages}
                totalElements={totalElements}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
              />
            </>
          )}
        </>
      )}

      {/* New / Edit Notification Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSend} className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto dark:bg-gray-800">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {!selectedNotification ? "New Notification" : isFailed ? "Edit Failed Notification" : "Notification Details"}
              </h2>
              {selectedNotification && (
                <p className="text-xs text-gray-400 mt-1">Status: <span className="font-semibold uppercase">{selectedNotification.status}</span></p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Case Number</label>
                <select
                  value={formData.caseDetails.id}
                  onChange={(e) => setFormData({ ...formData, caseDetails: { id: e.target.value } })}
                  className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl disabled:bg-gray-100 disabled:text-gray-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                  disabled={!isEditable}
                  required
                >
                  <option value="">Select Case</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>{c.caseNumber} - {c.plaintiff}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Channel</label>
                <select
                  value={formData.channel}
                  onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
                  className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl disabled:bg-gray-100 disabled:text-gray-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                  disabled={!isEditable}
                >
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">
                  Recipient {formData.channel === "whatsapp" ? "(phone number)" : "(email address)"}
                </label>
                <input
                  type={formData.channel === "whatsapp" ? "tel" : "email"}
                  value={formData.recipient}
                  onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
                  placeholder={formData.channel === "whatsapp" ? "+91 XXXXX XXXXX" : "recipient@example.com"}
                  className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl disabled:bg-gray-100 disabled:text-gray-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                  disabled={!isEditable}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1 dark:text-gray-300">Message</label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full p-3 border border-gray-300 bg-white text-gray-900 rounded-xl h-28 disabled:bg-gray-100 disabled:text-gray-500 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                  disabled={!isEditable}
                  required
                />
              </div>

              {selectedNotification && !isFailed && (
                <p className="text-xs text-gray-400">
                  Sent: {formatDateTime(selectedNotification.sentAt)}
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={closeModal} className="flex-1 py-3 border rounded-xl text-gray-700 dark:border-gray-600 dark:text-gray-300">
                {isEditable ? "Cancel" : "Close"}
              </button>
              {isEditable && !isFailed && (
                <button type="submit" disabled={saving} className="flex-1 py-3 bg-purple-700 text-white rounded-xl disabled:bg-purple-400">
                  {saving ? "Sending..." : "Send"}
                </button>
              )}
              {isFailed && (
                <>
                  <button type="submit" disabled={saving} className="flex-1 py-3 border border-purple-700 text-purple-700 rounded-xl disabled:opacity-50 dark:text-purple-400">
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button type="button" onClick={handleResend} disabled={resending} className="flex-1 py-3 bg-purple-700 text-white rounded-xl disabled:bg-purple-400">
                    {resending ? "Resending..." : "Resend"}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
