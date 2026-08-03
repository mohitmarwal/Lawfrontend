import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { NEW_UI } from "../config/ui";

export default function DisposeOfCases() {
  // New UI consolidates All/Pending/Disposed/My cases into one tabbed page.
  if (NEW_UI) {
    return <Navigate to="/cases/all" replace />;
  }

  const [cases, setCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [visibleColumns, setVisibleColumns] = useState({
    offFileNo: true,
    regCaseNo: true,
    partiesName: true,
    court: true,
    disposedDate: true,
    action: true,
  });

  useEffect(() => {
    fetchDisposedCases();
  }, [page, pageSize]);

  const fetchDisposedCases = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/cases/status/Disposed/paged", { params: { page, size: pageSize } });
      setCases(response.data?.content || []);
      setTotalPages(response.data?.totalPages || 0);
      setTotalElements(response.data?.totalElements || 0);
    } catch (err) {
      console.error("Error loading archived matter indexes:", err);
      setError("Failed to fetch disposed directory items from the API server.");
    } finally {
      setLoading(false);
    }
  };

  const displayRows = cases.filter(c =>
    c.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.defendant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.officeFileNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.courtId || c.courtName)?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openDetails = (caseItem) => {
    setSelectedCase(caseItem);
  };

  const closeModal = () => {
    setSelectedCase(null);
  };

  const handleReopen = async (id) => {
    if (!window.confirm("Reopen this disposed case?")) return;

    try {
      await axiosInstance.put(`/api/cases/${id}`, { status: "Pending" });
      alert("Case reopened successfully!");
      fetchDisposedCases();
    } catch (err) {
      alert("Failed to reopen case.");
    }
  };

  const handleCopy = () => {
    const text = displayRows.map(r => `${r.officeFileNumber}\t${r.caseNumber}\t${r.plaintiff} vs ${r.defendant}\t${r.courtId || r.courtName}`).join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied archived dataset folder registry to clipboard!");
  };

  const handleExportFile = (type) => {
    const headers = ["Off. File No", "Reg. Case No", "Parties Name", "Court", "Disposed of Date"];
    const rows = displayRows.map(r => [r.officeFileNumber, r.caseNumber, `${r.plaintiff} vs ${r.defendant}`, r.courtId || r.courtName, r.nextDate || r.filingDate]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [headers.join(delimiter), ...rows.map(row => row.join(delimiter))].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Disposed_Cases_Archive.${type === "csv" ? "csv" : "xls"}`);
    link.click();
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      {/* Title Header Block */}
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400 print:hidden">Cases / Directory</span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Dispose of Cases</h1>
        <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Archived / disposed matters.</p>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {/* Main Table Interface Grid Panel */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">

        {/* Core Control Toolbar Layout Area */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => handleExportFile("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Excel</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">PDF</button>
            <button onClick={() => handleExportFile("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">CSV</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button
                onClick={() => setShowColVisibility(!showColVisibility)}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1"
              >
                Column visibility ▾
              </button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-48 space-y-1 text-xs">
                  {Object.keys(visibleColumns).map((colKey) => (
                    <label key={colKey} className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer capitalize">
                      <input
                        type="checkbox"
                        checked={visibleColumns[colKey]}
                        onChange={() => setVisibleColumns(prev => ({ ...prev, [colKey]: !prev[colKey] }))}
                        className="rounded text-purple-600 focus:ring-purple-500 h-3.5 w-3.5"
                      />
                      <span>{colKey.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <input
              type="text"
              placeholder="Search archived files..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Structural Matrix Core Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                {visibleColumns.offFileNo && <th className="p-3 w-16">#Off. File No.</th>}
                {visibleColumns.regCaseNo && <th className="p-3">Reg. Case No.</th>}
                {visibleColumns.partiesName && <th className="p-3">Parties Name</th>}
                {visibleColumns.court && <th className="p-3">Court</th>}
                {visibleColumns.disposedDate && <th className="p-3">Disposed of Date</th>}
                {visibleColumns.action && <th className="p-3 w-20 print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400 dark:text-gray-400 font-medium bg-gray-50/10 dark:bg-gray-700/50 animate-pulse">
                    Parsing closed archival directories from server database...
                  </td>
                </tr>
              ) : displayRows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400 dark:text-gray-400 bg-gray-50/20 dark:bg-gray-700/50">
                    No closed or disposed litigation cases found inside the active directory indexes.
                  </td>
                </tr>
              ) : (
                displayRows.map((row) => (
                  <tr key={row.id || row.caseNumber} className="hover:bg-gray-50/50 dark:hover:bg-gray-700 transition-colors">
                    {visibleColumns.offFileNo && <td className="p-3 font-semibold text-gray-500 dark:text-gray-400 ">{row.officeFileNumber}</td>}
                    {visibleColumns.regCaseNo && <td className="p-3 font-bold text-gray-400 dark:text-gray-400 line-through decoration-gray-300 dark:decoration-gray-600">{row.caseNumber}</td>}
                    {visibleColumns.partiesName && (
                      <td className="p-3 font-medium text-gray-600 dark:text-gray-300 ">
                        {row.plaintiff} <span className="text-gray-400 dark:text-gray-400  font-normal">vs</span> {row.defendant}
                      </td>
                    )}
                    {visibleColumns.court && <td className="p-3 font-medium text-gray-500 dark:text-gray-400 ">{row.courtId || row.courtName}</td>}
                    {visibleColumns.disposedDate && (
                      <td className="p-3 font-semibold text-gray-700 dark:text-gray-300 bg-gray-50/40 dark:bg-gray-700/50">
                        {row.nextDate || row.previousDate || "15 Dec 2024"}
                      </td>
                    )}
                    {visibleColumns.action && (
                      <td className="p-3 flex items-center space-x-1.5 print:hidden">
                        <button
                          onClick={() => openDetails(row)}
                          className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded"
                          title="View Record"
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => handleReopen(row.id)}
                          className="p-1 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/40 rounded"
                          title="Reopen Case"
                        >
                          🔄
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Items Stats Counter Line */}
        <div className="p-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-100 dark:border-gray-700 text-[11px] text-gray-400 dark:text-gray-400 font-medium flex justify-between items-center">
          <span>Displaying {displayRows.length} of {cases.length} on this page ({totalElements} disposed total)</span>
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

      {/* View Details Modal */}
      {selectedCase && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto shadow-2xl">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 rounded-t-2xl">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 ">Disposed Case Details</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">{selectedCase.caseNumber}</p>
              </div>
              <button onClick={closeModal} className="text-3xl text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Plaintiff</p>
                  <p className="font-medium text-lg">{selectedCase.plaintiff}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Defendant</p>
                  <p className="font-medium text-lg">{selectedCase.defendant}</p>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Description / Summary</p>
                <p className="mt-1 text-gray-700 dark:text-gray-300 ">{selectedCase.description || "No description available"}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Filing Date</p>
                  <p>{selectedCase.filingDate || "-"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Disposed Date</p>
                  <p className="font-bold">{selectedCase.nextDate || selectedCase.previousDate}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Court</p>
                  <p className="font-medium">{selectedCase.court?.name || selectedCase.courtId || selectedCase.courtName}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400 ">Status</p>
                  <span className="px-3 py-1 bg-gray-100 dark:bg-gray-900/40 text-gray-600 dark:text-gray-300 rounded-full text-sm font-medium">Disposed of</span>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400  mb-2">Office File No.</p>
                <p className="font-medium">{selectedCase.officeFileNumber}</p>
              </div>
            </div>

            <div className="p-6 border-t flex justify-end bg-gray-50 dark:bg-gray-700/50 rounded-b-2xl">
              <button onClick={closeModal} className="px-8 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}