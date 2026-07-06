import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

const formatDateTime = (value) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
};

// Handles either a flat caseDetailsId string or a nested caseDetails object,
// depending on how the API serializes the @ManyToOne relation.
const getCaseId = (n) => n.caseDetails?.id || n.caseDetailsId || n.caseDetails || "-";

export default function Approved() {
  const [notifications, setNotifications] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState({
    referenceNo: true,
    channel: true,
    message: true,
    sentAt: true,
    caseId: true,
    status: true,
  });

  useEffect(() => {
    fetchApprovedNotifications();
  }, []);

  const fetchApprovedNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/notifications/status/APPROVED");
      setNotifications(response.data || []);
    } catch (err) {
      console.error("Error loading approved notifications:", err);
      setError("Unable to load approved notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const displayRows = notifications.filter(
    (n) =>
      n.referenceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.channel?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.message?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="border-b border-gray-100 pb-4">
        <span className="text-xs font-semibold text-gray-400 print:hidden">
          Notifications / Approved
        </span>
        <h1 className="text-2xl font-black text-amber-900 mt-1">Approved Notifications</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Notifications cleared for dispatch pending final send-out.
        </p>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="relative flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100"
            >
              Print Log
            </button>
            <button
              onClick={() => setShowColVisibility(!showColVisibility)}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100"
            >
              Columns ▾
            </button>
            {showColVisibility && (
              <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-40 w-48 text-xs space-y-1">
                {Object.keys(visibleColumns).map((col) => (
                  <label
                    key={col}
                    className="flex items-center space-x-2 p-1 cursor-pointer capitalize hover:bg-gray-50 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[col]}
                      onChange={() =>
                        setVisibleColumns((p) => ({ ...p, [col]: !p[col] }))
                      }
                      className="rounded text-purple-600"
                    />
                    <span>{col.replace(/([A-Z])/g, " $1")}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <input
            type="text"
            placeholder="Search approved notifications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                {visibleColumns.referenceNo && <th className="p-3 w-32">Reference No</th>}
                {visibleColumns.channel && <th className="p-3 w-24">Channel</th>}
                {visibleColumns.message && <th className="p-3">Message</th>}
                {visibleColumns.sentAt && <th className="p-3 w-36">Sent At</th>}
                {visibleColumns.caseId && <th className="p-3 w-32">Case</th>}
                {visibleColumns.status && <th className="p-3 w-24 text-center">Status</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400 font-medium animate-pulse">
                    Loading approved notifications...
                  </td>
                </tr>
              ) : displayRows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400">
                    No approved notifications found.
                  </td>
                </tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} className="hover:bg-gray-50/50 transition-colors">
                    {visibleColumns.referenceNo && (
                      <td className="p-3 font-mono font-bold text-gray-900">{n.referenceNo}</td>
                    )}
                    {visibleColumns.channel && (
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100 uppercase">
                          {n.channel}
                        </span>
                      </td>
                    )}
                    {visibleColumns.message && (
                      <td className="p-3 text-gray-600 leading-relaxed max-w-sm break-words">
                        {n.message}
                      </td>
                    )}
                    {visibleColumns.sentAt && (
                      <td className="p-3 font-mono text-gray-500">{formatDateTime(n.sentAt)}</td>
                    )}
                    {visibleColumns.caseId && (
                      <td className="p-3 font-mono text-gray-500">{getCaseId(n)}</td>
                    )}
                    {visibleColumns.status && (
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 tracking-wide uppercase">
                          {n.status}
                        </span>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}