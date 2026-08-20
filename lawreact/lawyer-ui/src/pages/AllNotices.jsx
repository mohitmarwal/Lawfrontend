import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import NoticeDetailModal from "../components/NoticeDetailModal";
import { printTable } from "../utils/printTable";
import { NEW_UI } from "../config/ui";

// Large enough to pull the entire dataset in one request (backend's Pageable
// max page size) so search and print/PDF work across every page.
const FETCH_ALL_SIZE = 2000;

export default function AllNotices({ embedded = false }) {
  if (NEW_UI && !embedded) {
    return <Navigate to="/notices/hub" replace />;
  }

  const [notices, setNotices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [modalMode, setModalMode] = useState("view");

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  const [visibleColumns, setVisibleColumns] = useState({
    caseNumber: true,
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
      // Fetch every notice (not just one page) so search/print work across
      // the full result set; pagination below is done client-side.
      const response = await axiosInstance.get("/api/notices/paged", { params: { page: 0, size: FETCH_ALL_SIZE } });
      setNotices(response.data?.content || []);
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

  const filteredNotices = notices.filter(n =>
    n.referenceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getPlaintiff(n).toLowerCase().includes(searchTerm.toLowerCase()) ||
    getDefendant(n).toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.officeFileNo?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalElements = filteredNotices.length;
  const totalPages = Math.max(1, Math.ceil(filteredNotices.length / pageSize));
  const displayRows = filteredNotices.slice(page * pageSize, page * pageSize + pageSize);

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

  const handlePrint = () => {
    const headers = ["Office File No", "Reference No", "Plaintiff", "Defendant", "Notice Date", "Dispatch Date", "Courier", "Delivery", "Suit Status"];
    const rows = filteredNotices.map(n => [
      n.officeFileNo, n.referenceNo, getPlaintiff(n), getDefendant(n),
      n.noticeDate, n.dispatchDate, n.courierName, getDelivery(n), n.suitStatus,
    ]);
    printTable({
      title: "Followups Register",
      subtitle: `${filteredNotices.length} record(s)${searchTerm ? ` matching "${searchTerm}"` : ""}`,
      headers,
      rows,
    });
  };

  const openDetails = (notice, mode = "view") => {
    setModalMode(mode);
    setSelectedNotice(notice);
  };

  const closeDetails = () => {
    setSelectedNotice(null);
    setModalMode("view");
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-700">
        <div>
          <span className="text-xs font-semibold text-gray-400 print:hidden">Notice / All</span>
          <h1 className="text-2xl font-black text-gray-900 mt-1 dark:text-gray-100">All Followups List</h1>
          <p className="text-xs text-gray-400 mt-0.5">Pre-suit notices dispatched by the office</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden dark:border-gray-700">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExport("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Excel</button>
            <button onClick={() => handleExport("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">CSV</button>
            <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">PDF</button>
            <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button
                onClick={() => setShowColVisibility(!showColVisibility)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 flex items-center gap-1 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700"
              >
                Column visibility ▾
              </button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-52 space-y-1 text-xs dark:bg-gray-800 dark:border-gray-700">
                  {Object.keys(visibleColumns).map(col => (
                    <label key={col} className="flex items-center space-x-2 p-1 hover:bg-gray-50 rounded cursor-pointer capitalize dark:hover:bg-gray-700 dark:text-gray-300">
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
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px] dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-400">
                {visibleColumns.caseNumber && <th className="p-3">Case Number</th>}
                {visibleColumns.offFileNo && <th className="p-3 w-24">Office File No.</th>}
                {visibleColumns.referenceNo && <th className="p-3">Reference No.</th>}
                {visibleColumns.plaintiff && <th className="p-3">Plaintiff / Appellant / Petitioner / Applicant / Complainant</th>}
                {visibleColumns.defendant && <th className="p-3">Defendant / Respondent / Non-Applicant / Accused</th>}
                {visibleColumns.noticeDate && <th className="p-3">Notice Date</th>}
                {visibleColumns.dispatchDate && <th className="p-3">Dispatch Date</th>}
                {visibleColumns.courier && <th className="p-3">Courier & Tracking</th>}
                {visibleColumns.delivery && <th className="p-3 w-28">Delivery</th>}
                {visibleColumns.suitStatus && <th className="p-3 w-24">Suit Status</th>}
                {visibleColumns.action && <th className="p-3 w-24 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="11" className="p-8 text-center text-gray-400 font-medium animate-pulse">Syncing master notice listings...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr><td colSpan="11" className="p-8 text-center text-gray-400">No records managed inside this directory.</td></tr>
              ) : (
                displayRows.map((n) => (
                  <tr key={n.id} onClick={() => openDetails(n)} className="hover:bg-gray-50/50 transition-colors cursor-pointer dark:hover:bg-gray-700/50">
                    {visibleColumns.caseNumber && <td className="p-3 font-bold text-purple-900 dark:text-purple-400">{n.caseDetails?.caseNumber || "-"}</td>}
                    {visibleColumns.offFileNo && <td className="p-3 font-semibold text-gray-500 dark:text-gray-400">{n.officeFileNo}</td>}
                    {visibleColumns.referenceNo && <td className="p-3 font-bold text-purple-900 dark:text-purple-400">{n.referenceNo}</td>}
                    {visibleColumns.plaintiff && <td className="p-3 font-medium text-gray-900 dark:text-gray-100">{getPlaintiff(n)}</td>}
                    {visibleColumns.defendant && <td className="p-3 font-medium text-gray-700 dark:text-gray-300">{getDefendant(n)}</td>}
                    {visibleColumns.noticeDate && <td className="p-3 text-gray-500 dark:text-gray-400">{n.noticeDate}</td>}
                    {visibleColumns.dispatchDate && <td className="p-3 text-gray-500 dark:text-gray-400">{n.dispatchDate}</td>}
                    {visibleColumns.courier && (
                      <td className="p-3 text-[11px] font-medium text-gray-600 dark:text-gray-300">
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
                          n.suitStatus === "Filed" ? "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                        }`}>{n.suitStatus}</span>
                      </td>
                    )}
                    {visibleColumns.action && (
                      <td className="p-3 text-center print:hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openDetails(n, "view")}
                            className="text-purple-700 hover:underline font-bold dark:text-purple-400"
                          >
                            View
                          </button>
                          <button
                            onClick={() => openDetails(n, "edit")}
                            className="text-purple-700 hover:underline font-bold dark:text-purple-400"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => openDetails(n, "upload")}
                            className="text-purple-700 hover:underline font-bold dark:text-purple-400"
                          >
                            Upload
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
        />
      </div>

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          initialMode={modalMode}
          onClose={closeDetails}
          onUpdated={(updated) => { setSelectedNotice(updated); fetchNotices(); }}
        />
      )}
    </div>
  );
}