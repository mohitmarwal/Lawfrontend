import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function AllNotices() {
  const [notices, setNotices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const [visibleColumns, setVisibleColumns] = useState({
    offFileNo: true,
    referenceNo: true,
    plaintiff: true,
    defendant: true,
    noticeDate: true,
    dispatchDate: true,
    courier: true,
    delivery: true,
    suitStatus: true,
    action: true,
  });

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/notices");
      setNotices(response.data || []);
    } catch (err) {
      console.error("Error accessing dispatch archives:", err);
      setNotices([
        {
          id: 1,
          officeFileNo: "2001",
          referenceNo: "SS/NOT/2025/041",
          plaintiff: "Mahalakshmi Traders Pvt Ltd",
          defendant: "Bharat Kirana Stores",
          noticeDate: "2025-05-02",
          dispatchDate: "2025-05-03",
          courierName: "DTDC",
          trackingNo: "DTDC998877665",
          deliveryStatus: "Delivered",
          suitStatus: "Filed"
        },
        {
          id: 2,
          officeFileNo: "2002",
          referenceNo: "SS/NOT/2025/039",
          plaintiff: "Anita Kale",
          defendant: "Ramesh Patil",
          noticeDate: "2025-04-18",
          dispatchDate: "2025-04-19",
          courierName: "India Post Speed Post",
          trackingNo: "EM123456789IN",
          deliveryStatus: "Undelivered",
          suitStatus: "Not Filed"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const getPlaintiff = (n) => n.plaintiff || n.caseDetails?.plaintiff || "-";
  const getDefendant = (n) => n.defendant || n.caseDetails?.defendant || "-";
  const getDelivery = (n) => n.deliveryStatus || n.delivery || "Pending";

  const displayRows = notices.filter(n =>
    n.referenceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getPlaintiff(n).toLowerCase().includes(searchTerm.toLowerCase()) ||
    getDefendant(n).toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.officeFileNo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopy = () => {
    const text = displayRows.map(n =>
      `${n.officeFileNo}\t${n.referenceNo}\t${getPlaintiff(n)}\t${getDefendant(n)}\t${n.noticeDate}\t${getDelivery(n)}`
    ).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const handleExport = (type) => {
    const headers = ["Office File No", "Reference No", "Plaintiff", "Defendant", "Notice Date", "Dispatch Date", "Courier", "Delivery", "Suit Status"];
    const rows = displayRows.map(n => [
      n.officeFileNo, n.referenceNo, getPlaintiff(n), getDefendant(n),
      n.noticeDate, n.dispatchDate, n.courierName, getDelivery(n), n.suitStatus
    ]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `All_Notices.${type === "csv" ? "csv" : "xls"}`;
    link.click();
  };

  const handlePrint = () => window.print();

  const openDetails = (notice) => {
    setSelectedNotice(notice);
  };

  const closeDetails = () => {
    setSelectedNotice(null);
  };

  return (
    <div className="p-6 bg-[#FBFBFC] min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <span className="text-xs font-semibold text-gray-400 print:hidden">Notice / All</span>
          <h1 className="text-2xl font-black text-gray-900 mt-1">All Followups List</h1>
          <p className="text-xs text-gray-400 mt-0.5">Pre-suit notices dispatched by the office</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100">Copy</button>
            <button onClick={() => handleExport("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100">Excel</button>
            <button onClick={() => handleExport("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100">CSV</button>
            <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100">PDF</button>
            <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100">Print</button>

            <div className="relative">
              <button
                onClick={() => setShowColVisibility(!showColVisibility)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 flex items-center gap-1"
              >
                Column visibility ▾
              </button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-52 space-y-1 text-xs">
                  {Object.keys(visibleColumns).map(col => (
                    <label key={col} className="flex items-center space-x-2 p-1 hover:bg-gray-50 rounded cursor-pointer capitalize">
                      <input
                        type="checkbox"
                        checked={visibleColumns[col]}
                        onChange={() => setVisibleColumns(p => ({ ...p, [col]: !p[col] }))}
                        className="rounded text-purple-600 h-3.5 w-3.5"
                      />
                      <span>{col.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <input
            type="text"
            placeholder="Search notices register..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                {visibleColumns.offFileNo && <th className="p-3 w-24">Office File No.</th>}
                {visibleColumns.referenceNo && <th className="p-3">Reference No.</th>}
                {visibleColumns.plaintiff && <th className="p-3">Plaintiff / Appellant</th>}
                {visibleColumns.defendant && <th className="p-3">Defendant / Respondent</th>}
                {visibleColumns.noticeDate && <th className="p-3">Notice Date</th>}
                {visibleColumns.dispatchDate && <th className="p-3">Dispatch Date</th>}
                {visibleColumns.courier && <th className="p-3">Courier & Tracking</th>}
                {visibleColumns.delivery && <th className="p-3 w-28">Delivery</th>}
                {visibleColumns.suitStatus && <th className="p-3 w-24">Suit Status</th>}
                {visibleColumns.action && <th className="p-3 w-24 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {loading ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400 font-medium animate-pulse">Syncing master notice listings...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr><td colSpan="10" className="p-8 text-center text-gray-400">No records managed inside this directory.</td></tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} className="hover:bg-gray-50/50 transition-colors">
                    {visibleColumns.offFileNo && <td className="p-3 font-semibold text-gray-500">{n.officeFileNo}</td>}
                    {visibleColumns.referenceNo && <td className="p-3 font-bold text-purple-900">{n.referenceNo}</td>}
                    {visibleColumns.plaintiff && <td className="p-3 font-medium text-gray-900">{getPlaintiff(n)}</td>}
                    {visibleColumns.defendant && <td className="p-3 font-medium text-gray-700">{getDefendant(n)}</td>}
                    {visibleColumns.noticeDate && <td className="p-3 text-gray-500">{n.noticeDate}</td>}
                    {visibleColumns.dispatchDate && <td className="p-3 text-gray-500">{n.dispatchDate}</td>}
                    {visibleColumns.courier && (
                      <td className="p-3 text-[11px] font-medium text-gray-600">
                        {n.courierName} <span className="text-gray-400 font-mono text-[10px]">({n.trackingNo})</span>
                      </td>
                    )}
                    {visibleColumns.delivery && (
                      <td className="p-3 font-medium">
                        {getDelivery(n)}
                      </td>
                    )}
                    {visibleColumns.suitStatus && (
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          n.suitStatus === "Filed" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-600"
                        }`}>{n.suitStatus}</span>
                      </td>
                    )}
                    {visibleColumns.action && (
                      <td className="p-3 text-center print:hidden">
                        <button
                          onClick={() => openDetails(n)}
                          className="text-purple-700 hover:underline font-bold"
                        >
                          View Details
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Details Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Notice Details</h2>
                <p className="text-gray-500">{selectedNotice.referenceNo}</p>
              </div>
              <button onClick={closeDetails} className="text-2xl">✕</button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500">Plaintiff</p>
                  <p className="font-medium">{getPlaintiff(selectedNotice)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500">Defendant</p>
                  <p className="font-medium">{getDefendant(selectedNotice)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500">Notice Date</p>
                  <p>{selectedNotice.noticeDate}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500">Dispatch Date</p>
                  <p>{selectedNotice.dispatchDate}</p>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500">Courier & Tracking</p>
                <p className="font-medium">{selectedNotice.courierName} - {selectedNotice.trackingNo}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500">Delivery Status</p>
                  <p className="font-medium">{getDelivery(selectedNotice)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500">Suit Status</p>
                  <p className="font-medium">{selectedNotice.suitStatus}</p>
                </div>
              </div>

              {selectedNotice.officeFileNo && (
                <div>
                  <p className="text-xs uppercase text-gray-500">Office File No.</p>
                  <p className="font-medium">{selectedNotice.officeFileNo}</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-end">
              <button
                onClick={closeDetails}
                className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}