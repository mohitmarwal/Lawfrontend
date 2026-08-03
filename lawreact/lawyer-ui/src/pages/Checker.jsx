import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import { printTable } from "../utils/printTable";
import { useAdminAccess } from "../hooks/useAdminAccess";

export default function Checker() {
  const { checking, allowed } = useAdminAccess();
  if (checking) {
    return <div className="p-6 text-sm text-gray-400 dark:text-gray-400 animate-pulse">Checking access…</div>;
  }
  if (!allowed) {
    return <Navigate to="/dashboard" replace />;
  }

  const [pendingEntries, setPendingEntries] = useState([]);
  const [approvedEntries, setApprovedEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showPendingCols, setShowPendingCols] = useState(false);
  const [showApprovedCols, setShowApprovedCols] = useState(false);

  const [pendingVisible, setPendingVisible] = useState({
    case: true, hearingDate: true, nextDate: true, court: true,
    summary: true, enteredBy: true, action: true
  });

  const [approvedVisible, setApprovedVisible] = useState({
    case: true, hearingDate: true, nextDate: true, court: true,
    summary: true, enteredBy: true, approvedDate: true
  });

  useEffect(() => {
    fetchCheckerData();
  }, []);

  const fetchCheckerData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axiosInstance.get("/api/cases");

      const allData = response.data || [];

      const processed = allData.map(item => ({
        id: item.id,
        caseNo: item.caseNumber || item.officeFileNumber || item.id || "N/A",
        hearingDate: item.hearingDate || item.nextDate || item.filingDate || "-",
        nextDate: item.nextDate || "-",
        court: item.court?.name || item.court || "-",
        summary: item.description || "No summary available",
        enteredBy: "Adv. Saurabh Sarda",
        approvedDate: item.approvedOn || "Approved",
        approved: item.approved === true
      }));

      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const recentApproved = processed.filter(e => {
        if (!e.approved) return false;
        const approvedDate = new Date(e.approvedDate);
        return !isNaN(approvedDate) && approvedDate >= oneWeekAgo;
      });

      setPendingEntries(processed.filter(e => !e.approved));
      setApprovedEntries(recentApproved);

    } catch (err) {
      console.error(err);
      setError("Using sample data.");

      setPendingEntries([
        { id: "case-001", caseNo: "RCS/214/2024", hearingDate: "2026-07-05", nextDate: "2026-07-15", court: "District Court Bengaluru", summary: "Final arguments heard.", enteredBy: "Adv. Saurabh Sarda", approved: false }
      ]);
      setApprovedEntries([
        { id: "case-002", caseNo: "TEST/001/2026", hearingDate: "2026-07-05", nextDate: "2026-07-05", court: "District Court Bengaluru", summary: "No summary available", enteredBy: "Adv. Saurabh Sarda", approvedDate: "2026-07-03", approved: true }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!id) return alert("Invalid ID");
    if (!window.confirm("Approve this hearing entry?")) return;

    try {
      await axiosInstance.post(`/api/cases/checker/approve/${id}`);
      fetchCheckerData();
    } catch (err) {
      alert("Failed to approve entry.");
    }
  };

  // Button Functions
  const handleCopy = (data, title) => {
    const text = data.map(e =>
      `${e.caseNo}\t${e.hearingDate}\t${e.nextDate}\t${e.court}\t${e.summary}`
    ).join("\n");
    navigator.clipboard.writeText(text);
    alert(`${title} copied to clipboard!`);
  };

  const handleExport = (data, type, title) => {
    const headers = ["Case", "Hearing Date", "Next Date", "Court", "Summary", "Entered By"];
    const rows = data.map(e => [
      e.caseNo, e.hearingDate, e.nextDate, e.court, e.summary, e.enteredBy
    ]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title}.${type === "csv" ? "csv" : "xls"}`;
    link.click();
  };

  const handlePrint = (data, title) => {
    const headers = ["Case", "Hearing Date", "Next Date", "Court", "Summary", "Entered By"];
    const rows = data.map((e) => [e.caseNo, e.hearingDate, e.nextDate, e.court, e.summary, e.enteredBy]);
    printTable({
      title,
      subtitle: `${data.length} record(s)`,
      headers,
      rows,
    });
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-8 print:bg-white print:p-0">
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Checker</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Checker</h1>
        <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Approve hearing entries submitted by associates</p>
      </div>

      {/* Awaiting Approval */}
      <div className="space-y-3">
        <h2 className="text-sm font-black text-amber-900 dark:text-amber-300 tracking-wide uppercase flex items-center gap-2">
          ⏳ Awaiting Approval
          <span className="px-1.5 py-0.5 text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 rounded-md">({pendingEntries.length})</span>
        </h2>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          <div className="p-3 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => handleCopy(pendingEntries, "Awaiting Approval")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Copy</button>
              <button onClick={() => handleExport(pendingEntries, "xls", "Awaiting_Approval")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Excel</button>
              <button onClick={() => handleExport(pendingEntries, "csv", "Awaiting_Approval")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">CSV</button>
              <button onClick={() => handlePrint(pendingEntries, "Awaiting Approval")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">PDF</button>
              <button onClick={() => handlePrint(pendingEntries, "Awaiting Approval")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Print</button>

              <div className="relative">
                <button onClick={() => setShowPendingCols(!showPendingCols)} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1">Column visibility ▾</button>
                {showPendingCols && (
                  <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-52 space-y-1 text-xs">
                    {Object.keys(pendingVisible).map(col => (
                      <label key={col} className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer capitalize">
                        <input type="checkbox" checked={pendingVisible[col]} onChange={() => setPendingVisible(p => ({ ...p, [col]: !p[col] }))} className="rounded text-purple-600 dark:text-purple-400 h-3 w-3" />
                        <span>{col.replace(/([A-Z])/g, ' $1')}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                  {pendingVisible.case && <th className="p-3">Case</th>}
                  {pendingVisible.hearingDate && <th className="p-3">Hearing Date</th>}
                  {pendingVisible.nextDate && <th className="p-3">Next Date</th>}
                  {pendingVisible.court && <th className="p-3">Court</th>}
                  {pendingVisible.summary && <th className="p-3">Summary</th>}
                  {pendingVisible.enteredBy && <th className="p-3">Entered By</th>}
                  {pendingVisible.action && <th className="p-3 text-center print:hidden">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
                {loading ? (
                  <tr><td colSpan="7" className="p-8 text-center text-gray-400 dark:text-gray-400 animate-pulse">Loading pending entries...</td></tr>
                ) : pendingEntries.length === 0 ? (
                  <tr><td colSpan="7" className="p-10 text-center text-gray-400 dark:text-gray-400">All caught up — No pending approvals</td></tr>
                ) : (
                  pendingEntries.map((e) => (
                    <tr key={e.id} className="hover:bg-amber-50/30 dark:hover:bg-amber-900/10 transition-colors">
                      {pendingVisible.case && <td className="p-3 font-bold">{e.caseNo}</td>}
                      {pendingVisible.hearingDate && <td className="p-3">{e.hearingDate}</td>}
                      {pendingVisible.nextDate && <td className="p-3 text-purple-900 dark:text-purple-400 font-medium">{e.nextDate}</td>}
                      {pendingVisible.court && <td className="p-3">{e.court}</td>}
                      {pendingVisible.summary && <td className="p-3 text-gray-600 dark:text-gray-300">{e.summary}</td>}
                      {pendingVisible.enteredBy && <td className="p-3 text-gray-500 dark:text-gray-400">{e.enteredBy}</td>}
                      {pendingVisible.action && (
                        <td className="p-3 text-center print:hidden">
                          <button
                            onClick={() => handleApprove(e.id)}
                            className="px-4 py-1 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded"
                          >
                            Approve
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
      </div>

      {/* Recently Approved */}
      <div className="space-y-3">
        <h2 className="text-sm font-black text-emerald-900 dark:text-emerald-300 tracking-wide uppercase flex items-center gap-2">
          ✅ Recently Approved (Last 7 Days)
          <span className="px-1.5 py-0.5 text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-md">({approvedEntries.length})</span>
        </h2>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
          <div className="p-3 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => handleCopy(approvedEntries, "Recently Approved")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Copy</button>
              <button onClick={() => handleExport(approvedEntries, "xls", "Recently_Approved")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Excel</button>
              <button onClick={() => handleExport(approvedEntries, "csv", "Recently_Approved")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">CSV</button>
              <button onClick={() => handlePrint(approvedEntries, "Recently Approved")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">PDF</button>
              <button onClick={() => handlePrint(approvedEntries, "Recently Approved")} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700">Print</button>

              <div className="relative">
                <button onClick={() => setShowApprovedCols(!showApprovedCols)} className="px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1">Column visibility ▾</button>
                {showApprovedCols && (
                  <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-52 space-y-1 text-xs">
                    {Object.keys(approvedVisible).map(col => (
                      <label key={col} className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer capitalize">
                        <input type="checkbox" checked={approvedVisible[col]} onChange={() => setApprovedVisible(p => ({ ...p, [col]: !p[col] }))} className="rounded text-purple-600 dark:text-purple-400 h-3 w-3" />
                        <span>{col.replace(/([A-Z])/g, ' $1')}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                  {approvedVisible.case && <th className="p-3">Case</th>}
                  {approvedVisible.hearingDate && <th className="p-3">Hearing Date</th>}
                  {approvedVisible.nextDate && <th className="p-3">Next Date</th>}
                  {approvedVisible.court && <th className="p-3">Court</th>}
                  {approvedVisible.summary && <th className="p-3">Summary</th>}
                  {approvedVisible.enteredBy && <th className="p-3">Entered By</th>}
                  {approvedVisible.approvedDate && <th className="p-3">Approved On</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
                {approvedEntries.length === 0 ? (
                  <tr><td colSpan="7" className="p-10 text-center text-gray-400 dark:text-gray-400">No approved entries in last 7 days</td></tr>
                ) : (
                  approvedEntries.map((e) => (
                    <tr key={e.id} className="hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10 transition-colors">
                      {approvedVisible.case && <td className="p-3 font-bold text-purple-950 dark:text-purple-400">{e.caseNo}</td>}
                      {approvedVisible.hearingDate && <td className="p-3 text-gray-500 dark:text-gray-400">{e.hearingDate}</td>}
                      {approvedVisible.nextDate && <td className="p-3 text-gray-600 dark:text-gray-300 font-medium">{e.nextDate}</td>}
                      {approvedVisible.court && <td className="p-3 text-gray-600 dark:text-gray-300 font-semibold">{e.court}</td>}
                      {approvedVisible.summary && <td className="p-3 text-gray-600 dark:text-gray-300">{e.summary}</td>}
                      {approvedVisible.enteredBy && <td className="p-3 text-gray-400 dark:text-gray-400 font-medium">{e.enteredBy}</td>}
                      {approvedVisible.approvedDate && (
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded">
                            {e.approvedDate}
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
    </div>
  );
}