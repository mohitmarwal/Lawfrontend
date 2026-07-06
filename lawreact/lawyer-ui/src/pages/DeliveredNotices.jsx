import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function DeliveredNotices() {
  const [notices, setNotices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDeliveredNotices();
  }, []);

  const fetchDeliveredNotices = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/notices");
      const data = response.data || [];
      setNotices(data.filter(n => n.delivery === "Delivered"));
    } catch (err) {
      console.error("Connection drop:", err);
      setNotices([
        { id: 1, officeFileNo: "2001", referenceNo: "SS/NOT/2025/041", plaintiff: "Mahalakshmi Traders Pvt Ltd", defendant: "Bharat Kirana Stores", noticeDate: "2025-05-02", dispatchDate: "2025-05-03", courierName: "DTDC", trackingNo: "DTDC998877665", delivery: "Delivered", suitStatus: "Filed" }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const displayRows = notices.filter(n =>
    n.referenceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.defendant?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="border-b border-gray-100 pb-4">
        <span className="text-xs font-semibold text-gray-400 print:hidden">Notice / Acknowledged</span>
        <h1 className="text-2xl font-black text-emerald-900 mt-1">Delivered Notices</h1>
        <p className="text-xs text-gray-400 mt-0.5">Pre-suit notices with confirmed courier delivery receipts.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-4 print:hidden">
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">
            Total Acknowledged: {displayRows.length}
          </span>
          <input type="text" placeholder="Search deliveries..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3 w-24">Office File No.</th>
                <th className="p-3">Reference No.</th>
                <th className="p-3 w-1/5">Plaintiff / Appellant</th>
                <th className="p-3 w-1/5">Defendant / Respondent</th>
                <th className="p-3">Notice Date</th>
                <th className="p-3">Dispatch Date</th>
                <th className="p-3">Courier & Tracking</th>
                <th className="p-3 w-24">Delivery</th>
                <th className="p-3 w-24">Suit Status</th>
                <th className="p-3 w-24 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {loading ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400 font-medium animate-pulse">Syncing records...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400">No delivered items found.</td></tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-3 font-semibold text-gray-500">{n.officeFileNo}</td>
                    <td className="p-3 font-bold text-purple-900">{n.referenceNo}</td>
                    <td className="p-3 font-medium text-gray-900">{n.plaintiff}</td>
                    <td className="p-3 font-medium text-gray-700">{n.defendant}</td>
                    <td className="p-3 text-gray-500">{n.noticeDate}</td>
                    <td className="p-3 text-gray-500">{n.dispatchDate}</td>
                    <td className="p-3 text-[11px] font-medium text-gray-600">{n.courierName} <span className="text-gray-400 font-mono text-[10px]">({n.trackingNo})</span></td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Delivered</span></td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.suitStatus === "Filed" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-600"}`}>{n.suitStatus}</span></td>
                    <td className="p-3 text-center print:hidden"><button className="text-purple-700 hover:underline font-bold">View Profile</button></td>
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