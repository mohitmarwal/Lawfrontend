import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import NoticeDetailModal from "../components/NoticeDetailModal";

export default function DeliveredNotices() {
  const [notices, setNotices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);

  useEffect(() => {
    fetchDeliveredNotices();
  }, []);

  const fetchDeliveredNotices = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/notices");
      const data = response.data || [];
      // deliveryStatus (not "delivery") is the real API field, and its
      // values are uppercase - this filter previously never matched real
      // data, only the page's own hardcoded fallback rows.
      setNotices(data.filter((n) => (n.deliveryStatus || "").toUpperCase() === "DELIVERED"));
    } catch (err) {
      console.error("Connection drop:", err);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  const displayRows = notices.filter((n) =>
    n.referenceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.caseDetails?.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.caseDetails?.defendant?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="border-b border-gray-100 pb-4 dark:border-gray-700">
        <span className="text-xs font-semibold text-gray-400 print:hidden">Notice / Acknowledged</span>
        <h1 className="text-2xl font-black text-emerald-900 mt-1 dark:text-emerald-400">Delivered Notices</h1>
        <p className="text-xs text-gray-400 mt-0.5">Pre-suit notices with confirmed courier delivery receipts.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-4 print:hidden dark:border-gray-700">
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800">
            Total Acknowledged: {displayRows.length}
          </span>
          <input type="text" placeholder="Search deliveries..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px] dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-400">
                <th className="p-3 w-24">Office File No.</th>
                <th className="p-3">Reference No.</th>
                <th className="p-3 w-1/5">Plaintiff / Appellant / Petitioner / Applicant / Complainant</th>
                <th className="p-3 w-1/5">Defendant / Respondent / Non-Applicant / Accused</th>
                <th className="p-3">Notice Date</th>
                <th className="p-3">Dispatch Date</th>
                <th className="p-3">Courier & Tracking</th>
                <th className="p-3 w-24">Delivery</th>
                <th className="p-3 w-24">Suit Status</th>
                <th className="p-3 w-24 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400 font-medium animate-pulse">Syncing records...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400">No delivered items found.</td></tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} className="hover:bg-gray-50/50 transition-colors dark:hover:bg-gray-700/50">
                    <td className="p-3 font-semibold text-gray-500 dark:text-gray-400">{n.officeFileNo}</td>
                    <td className="p-3 font-bold text-purple-900 dark:text-purple-400">{n.referenceNo}</td>
                    <td className="p-3 font-medium text-gray-900 dark:text-gray-100">{n.caseDetails?.plaintiff || "-"}</td>
                    <td className="p-3 font-medium text-gray-700 dark:text-gray-300">{n.caseDetails?.defendant || "-"}</td>
                    <td className="p-3 text-gray-500 dark:text-gray-400">{n.noticeDate}</td>
                    <td className="p-3 text-gray-500 dark:text-gray-400">{n.dispatchDate}</td>
                    <td className="p-3 text-[11px] font-medium text-gray-600 dark:text-gray-300">{n.courierName} <span className="text-gray-400 font-mono text-[10px]">({n.trackingNumber})</span></td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800">Delivered</span></td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.suitStatus === "Filed" ? "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>{n.suitStatus}</span></td>
                    <td className="p-3 text-center print:hidden">
                      <button onClick={() => setSelectedNotice(n)} className="text-purple-700 hover:underline font-bold dark:text-purple-400">View Profile</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          onClose={() => setSelectedNotice(null)}
          onUpdated={(updated) => { setSelectedNotice(updated); fetchDeliveredNotices(); }}
        />
      )}
    </div>
  );
}
